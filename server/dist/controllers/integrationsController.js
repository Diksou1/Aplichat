import { SettingsModel } from "../models/Settings.js";
import { ChannelModel } from "../models/Channel.js";
import { UserModel } from "../models/User.js";
import { MessageModel } from "../models/Message.js";
import { logger } from "../utils/logger.js";
import { validateWhatsAppRuntimeConfig } from "../services/whatsappConfigService.js";
import { invalidateBotProfileCache } from "./botController.js";
import { invalidateConversationsCache } from "./conversationsController.js";
import { invalidateStatsCache } from "./statsController.js";
import { twilioService } from "../services/twilioService.js";
import { query } from "../config/database.js";
import { validateInstagramAccessToken, parseMetaTokenExpiryFromError } from "../services/instagramMessagingService.js";
import { getFreshTikTokConnection } from "../services/tiktokService.js";
import { checkWhatsAppAccountCapacity } from "../utils/ecosystemLimits.js";
async function assertWhatsAppCapacityAllowed(req, res) {
  const companyId = req.user?.company_id;
  const slotId = req.slotId || "slot-1";
  const existing = await ChannelModel.findOneByType(companyId, "whatsapp", slotId).catch(() => null);
  const alreadyConnected = Boolean(existing &&
    existing.status === "active" &&
    existing.external_id &&
    existing.external_id !== "pending_id" &&
    existing.access_token);
  const cap = await checkWhatsAppAccountCapacity(companyId, slotId, alreadyConnected);
  if (!cap.allowed) {
    res.status(402).json({
      success: false,
      code: cap.code,
      error: cap.error,
      isExtraAccount: cap.isExtra,
      requiresPayPerUse: true
    });
    return false;
  }
  return true;
}
async function respondAlreadyOpen(res, phoneNumberId, companyId, slotId, userId) {
  const { describeAccountConflict } = await import("./accountsController.js");
  const userEmailRow = await query("SELECT lower(email) AS email FROM system_users WHERE id = $1 LIMIT 1", [
    userId
  ]).catch(() => ({ rows: [] }));
  const conflict = await describeAccountConflict(
    phoneNumberId,
    companyId,
    slotId,
    String(userEmailRow.rows?.[0]?.email || "")
  );
  if (!conflict) {
    res.status(409).json({
      success: false,
      code: "PHONE_NUMBER_ID_IN_USE",
      alreadyOpen: false,
      error: `Este Phone Number ID (${phoneNumberId}) ya está vinculado a otra cuenta o slot en el CRM. Desconéctalo primero en esa cuenta o usa otro número.`
    });
    return;
  }
  const sameCompany = conflict.account?.companyId === companyId && conflict.switchable;
  res.status(409).json({
    success: false,
    code: "PHONE_NUMBER_ID_IN_USE",
    alreadyOpen: true,
    switchable: conflict.switchable,
    canTransfer: true,
    account: conflict.account,
    error: sameCompany
      ? `Esta cuenta (${conflict.account.name || phoneNumberId}) ya está abierta en tu CRM. Puedes cambiar a ella desde el selector de cuentas.`
      : `Esta cuenta (${conflict.account.name || phoneNumberId}) ya está abierta en otra empresa del CRM. Cambia de cuenta con el mismo correo o desconéctala allí primero.`
  });
}
const integStatusCache = /* @__PURE__ */ new Map();
const INTEG_STATUS_TTL_MS = 5 * 60 * 1e3;
function invalidateIntegStatusCache(companyId, slotId = "slot-1") {
  integStatusCache.delete(`${companyId}:${slotId}`);
  invalidateConversationsCache(companyId, slotId);
  invalidateStatsCache(companyId, slotId);
}
const WA_GRAPH = "https://graph.facebook.com/v21.0";
async function resolveWhatsAppRegisterPin(companyId, slotId, requestedPin) {
  const fromBody = String(requestedPin || "").trim();
  if (/^\d{6}$/.test(fromBody)) {
    await SettingsModel.set("whatsapp_2fa_pin", fromBody, "PIN 2FA WhatsApp", companyId, slotId);
    return fromBody;
  }
  const saved = String(await SettingsModel.get("whatsapp_2fa_pin", companyId, slotId) || "").trim();
  if (/^\d{6}$/.test(saved)) return saved;
  const generated = String(Math.floor(1e5 + Math.random() * 9e5));
  await SettingsModel.set("whatsapp_2fa_pin", generated, "PIN 2FA WhatsApp auto", companyId, slotId);
  return generated;
}
async function registerWhatsAppCloudNumber(axios, phoneNumberId, accessToken, pin) {
  try {
    await axios.post(
      `${WA_GRAPH}/${encodeURIComponent(phoneNumberId)}/register`,
      { messaging_product: "whatsapp", pin },
      { headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" } }
    );
    return { ok: true };
  } catch (e) {
    const msg = e?.response?.data?.error?.message || e?.response?.data?.error?.error_user_msg || e?.message || "Error al registrar n\xFAmero";
    const code = e?.response?.data?.error?.code;
    if (code === 100 || /already registered|already been registered/i.test(String(msg))) {
      return { ok: true };
    }
    logger.warn("WhatsApp /register fall\xF3", { phoneNumberId, msg, code });
    return { ok: false, error: msg };
  }
}
const DEFAULT_GMAIL_REDIRECT_URI = (process.env.API_PUBLIC_URL || "http://localhost:8080").replace(/\/$/, "") + "/api/public/gmail/oauth/callback";
const DEFAULT_GMAIL_SCOPES = "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.modify";
const getIntegrationsStatus = async (req, res) => {
  try {
    const companyId = req.user?.company_id;
    const slotId = req.slotId || "slot-1";
    const forceRefresh = req.query.refresh === "true";
    const cacheKey = `${companyId}:${slotId}`;
    const now = Date.now();
    const cached = integStatusCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > now) {
      res.set("X-Cache", "HIT");
      res.json(cached.data);
      return;
    }
    const [
      gmailClientId,
      gmailClientSecret,
      gmailRefreshToken,
      instagramUserToken,
      instagramTokenExpiresAt,
      messengerUserToken,
      tgToken,
      tgWebhook,
      twilioSid,
      twilioToken,
      twilioPhone
    ] = await Promise.all([
      SettingsModel.get("gmail_client_id", companyId, slotId),
      SettingsModel.get("gmail_client_secret", companyId, slotId),
      SettingsModel.get("gmail_refresh_token", companyId, slotId),
      SettingsModel.get("instagram_user_access_token", companyId, slotId),
      SettingsModel.get("instagram_token_expires_at", companyId, slotId),
      SettingsModel.get("messenger_user_access_token", companyId, slotId),
      SettingsModel.get("telegram_bot_token", companyId, slotId),
      SettingsModel.get("telegram_webhook_url", companyId, slotId),
      SettingsModel.get("twilio_account_sid", companyId, slotId),
      SettingsModel.get("twilio_auth_token", companyId, slotId),
      SettingsModel.get("twilio_phone_number", companyId, slotId)
    ]);
    const tiktokConn = companyId ? await getFreshTikTokConnection(companyId, slotId) : { connected: false };
    const gmailConfigured = Boolean(gmailClientId && gmailClientSecret);
    const gmailConnected = Boolean(gmailRefreshToken);
    const instagramToken = instagramUserToken?.trim() || "";
    let instagramExpiresAt = String(instagramTokenExpiresAt || "").trim();
    let instagramTokenValid = false;
    let instagramTokenError;
    if (instagramToken) {
      const validation = await validateInstagramAccessToken(instagramToken);
      instagramTokenValid = validation.valid;
      instagramTokenError = validation.error;
      if (!instagramTokenValid) {
        const parsed = parseMetaTokenExpiryFromError(instagramTokenError);
        if (parsed) instagramExpiresAt = parsed;
      }
    }
    const instagramTokenExpired = Boolean(instagramToken) && !instagramTokenValid;
    const instagramConnected = Boolean(instagramToken) && instagramTokenValid;
    const messengerConnected = Boolean(messengerUserToken?.trim());
    const telegramConnected = Boolean(tgToken?.trim() && tgWebhook?.trim());
    const twilioConnected = Boolean(twilioSid?.trim() && twilioToken?.trim() && twilioPhone?.trim());
    const channels = await ChannelModel.findAll(companyId, slotId);
    const whatsappChannel = channels.find((c) => c.type === "whatsapp");
    const whatsappConnected = whatsappChannel?.status === "active" && !!whatsappChannel.external_id && whatsappChannel.external_id !== "pending_id" && !!whatsappChannel.access_token;
    const responseData = {
      channels: {
        instagram: {
          connected: instagramConnected,
          tokenExpired: instagramTokenExpired,
          expiresAt: instagramExpiresAt || void 0
        },
        messenger: { connected: messengerConnected },
        whatsapp: { connected: whatsappConnected },
        telegram: { connected: telegramConnected },
        tiktok: {
          connected: Boolean(tiktokConn.connected),
          tokenExpired: Boolean(tiktokConn.tokenExpired),
          expiresAt: tiktokConn.expiresAt || void 0
        },
        sms: { connected: twilioConnected },
        email: { connected: gmailConnected }
      },
      gmail: { configured: gmailConfigured, connected: gmailConnected },
      email: gmailConnected,
      telegram: telegramConnected,
      whatsapp: whatsappConnected,
      instagram: instagramConnected,
      messenger: messengerConnected,
      tiktok: Boolean(tiktokConn.connected),
      sms: twilioConnected,
      publicApiUrl: process.env.API_PUBLIC_URL || ""
    };
    integStatusCache.set(cacheKey, { data: responseData, expiresAt: now + INTEG_STATUS_TTL_MS });
    res.set("X-Cache", "MISS");
    res.json(responseData);
  } catch (error) {
    logger.error("Error al obtener estado de integraciones", error);
    res.status(500).json({ error: "Error al obtener estado de integraciones" });
  }
};
const connectWhatsApp = async (req, res) => {
  try {
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    const { ok, missing } = await validateWhatsAppRuntimeConfig(companyId, slotId);
    if (!ok) {
      res.status(400).json({
        success: false,
        error: `WhatsApp no est\xE1 configurado. Faltan: ${missing.join(", ")}`,
        missing
      });
      return;
    }
    await SettingsModel.set("whatsapp_disabled", "false", "WhatsApp habilitado desde Waami", companyId, slotId);
    invalidateBotProfileCache("whatsapp", slotId, companyId);
    res.json({ success: true, connected: true });
  } catch (error) {
    logger.error("Error al conectar WhatsApp", error);
    res.status(500).json({ success: false, error: "Error al conectar WhatsApp" });
  }
};
const getWhatsAppConfig = async (req, res) => {
  try {
    const companyId = req.user?.company_id;
    const slotId = req.slotId || "slot-1";
    const channels = await ChannelModel.findAll(companyId, slotId);
    const whatsappChannel = channels.find((c) => c.type === "whatsapp");
    res.json({
      success: true,
      data: {
        phoneNumberId: whatsappChannel?.external_id || "",
        apiVersion: whatsappChannel?.settings?.apiVersion || "",
        disabled: whatsappChannel?.status !== "active",
        hasAccessToken: Boolean(whatsappChannel?.access_token),
        hasAppSecret: Boolean(whatsappChannel?.settings?.appSecret),
        hasVerifyToken: Boolean(whatsappChannel?.settings?.verifyToken)
      }
    });
  } catch (error) {
    logger.error("Error al obtener config de WhatsApp", error);
    res.status(500).json({ success: false, error: "Error al obtener config de WhatsApp" });
  }
};
const saveWhatsAppConfig = async (req, res) => {
  const phoneNumberId = String(req.body?.phoneNumberId || "").trim();
  const companyId = req.user?.company_id;
  const slotId = req.slotId || "slot-1";
  try {
    const accessToken = String(req.body?.accessToken || "").trim();
    const appSecret = String(req.body?.appSecret || "").trim();
    const verifyToken = String(req.body?.verifyToken || "").trim();
    const apiVersion = String(req.body?.apiVersion || "").trim();
    if (!phoneNumberId) {
      res.status(400).json({ success: false, error: "phoneNumberId es requerido" });
      return;
    }
    if (!accessToken) {
      res.status(400).json({ success: false, error: "accessToken es requerido" });
      return;
    }
    if (!companyId) {
      res.status(401).json({ success: false, error: "Empresa no identificada" });
      return;
    }
    if (!(await assertWhatsAppCapacityAllowed(req, res))) return;
    const channels = await ChannelModel.findAll(companyId, slotId);
    const whatsappChannel = channels.find((c) => c.type === "whatsapp");
    const existingByExternal = await ChannelModel.findAnyByExternalId(phoneNumberId, "whatsapp");
    if (existingByExternal && existingByExternal.id !== whatsappChannel?.id) {
      if (req.body?.transferExisting === true) {
        const { transferWhatsAppAccount } = await import("../utils/transferWhatsAppAccount.js");
        const fromCompanyId = String(existingByExternal.company_id || companyId);
        const fromSlotId = String(existingByExternal.slot_id || "slot-1");
        const transfer = await transferWhatsAppAccount({
          channelId: String(existingByExternal.id),
          fromCompanyId,
          fromSlotId,
          toCompanyId: companyId,
          toSlotId: slotId,
          phoneNumberId,
          accessToken,
          appSecret,
          verifyToken,
          apiVersion
        });
        if (!transfer.ok) {
          res.status(transfer.code === "INVALID_META_TOKEN" ? 403 : 500).json({
            success: false,
            code: transfer.code,
            error: transfer.error
          });
          return;
        }
        await SettingsModel.set("whatsapp_disabled", "false", "Apertura/traslado de cuenta con token válido", companyId, slotId);
        invalidateBotProfileCache("whatsapp", slotId, companyId);
        invalidateBotProfileCache("whatsapp", fromSlotId, fromCompanyId);
        invalidateIntegStatusCache(companyId, slotId);
        invalidateIntegStatusCache(fromCompanyId, fromSlotId);
        res.json({
          success: true,
          transferred: true,
          displayName: transfer.displayName,
          phoneNumber: transfer.phoneNumber,
          movedUsers: transfer.movedUsers,
          movedMessages: transfer.movedMessages,
          message: "Cuenta abierta en tu empresa con su historial de WhatsApp."
        });
        return;
      }
      await respondAlreadyOpen(res, phoneNumberId, companyId, slotId, req.user?.user_id);
      return;
    }
    const prevSettings = whatsappChannel?.settings || {};
    const mergedSettings = {
      ...prevSettings,
      appSecret: appSecret || prevSettings.appSecret || "",
      verifyToken: verifyToken || prevSettings.verifyToken || "",
      apiVersion: apiVersion || prevSettings.apiVersion || "v21.0"
    };
    if (whatsappChannel) {
      await query(
        `UPDATE channels SET external_id = $1, access_token = $2, settings = $3::jsonb, status = 'active', updated_at = NOW() WHERE id = $4`,
        [phoneNumberId, accessToken, JSON.stringify(mergedSettings), whatsappChannel.id]
      );
    } else {
      await ChannelModel.create({
        type: "whatsapp",
        external_id: phoneNumberId,
        access_token: accessToken,
        settings: mergedSettings,
        status: "active",
        slot_id: slotId,
        company_id: companyId
      });
    }
    await SettingsModel.set("whatsapp_disabled", "false", "Autodesbloqueo por registro manual", companyId, slotId);
    invalidateBotProfileCache("whatsapp", slotId, companyId);
    invalidateIntegStatusCache(companyId, slotId);
    res.json({ success: true, message: "Configuraci\xF3n de WhatsApp guardada correctamente" });
  } catch (error) {
    if (error?.code === "23505") {
      await respondAlreadyOpen(res, phoneNumberId, companyId, slotId, req.user?.user_id);
      return;
    }
    logger.error("Error al guardar config de WhatsApp", error);
    res.status(500).json({
      success: false,
      error: "Error al guardar config de WhatsApp",
      code: error?.code || void 0
    });
  }
};
const embeddedSignupWhatsApp = async (req, res) => {
  try {
    const { accessToken, code, phoneNumberId, wabaId } = req.body;
    let finalToken = accessToken;
    const companyId = req.user?.company_id;
    const slotId = req.slotId || "slot-1";
    if (!accessToken && !code && !phoneNumberId) {
      res.status(400).json({ success: false, error: "Token, C\xF3digo o phoneNumberId requerido" });
      return;
    }
    if (phoneNumberId && !accessToken && !code) {
      const channels2 = await ChannelModel.findAll(companyId, slotId);
      const existingChannel = channels2.find((c) => c.type === "whatsapp");
      if (!existingChannel?.access_token) {
        res.status(400).json({
          success: false,
          error: "Falta el c\xF3digo OAuth de Meta. Vuelve a iniciar el Asistente Meta y espera a que cierre el popup."
        });
        return;
      }
      const { query: qOnlyId } = await import("../config/database.js");
      await qOnlyId(
        `UPDATE channels SET external_id = $1, status = 'active', settings = COALESCE(settings, '{}'::jsonb) || $2::jsonb, updated_at = NOW() WHERE id = $3`,
        [phoneNumberId, JSON.stringify({ waba_id: wabaId || null, mode: "easy" }), existingChannel.id]
      );
      await SettingsModel.set("whatsapp_disabled", "false", "Autodesbloqueo por conexi\xF3n", companyId, slotId);
      invalidateBotProfileCache("whatsapp", slotId, companyId);
      invalidateIntegStatusCache(companyId, slotId);
      res.json({ success: true, message: "Canal vinculado", phoneId: phoneNumberId });
      return;
    }
    if (code) {
      try {
        const appId = await SettingsModel.get("meta_app_id", void 0, slotId) || "1868394237179539";
        const appSecret = await SettingsModel.get("meta_app_secret", void 0, slotId) || "6f4c042d78e5dbf611bcd85b6a6ffd59";
        const { default: axios2 } = await import("axios");
        const tokenResponse = await axios2.get(`https://graph.facebook.com/v21.0/oauth/access_token`, {
          params: { client_id: appId, client_secret: appSecret, code }
        });
        finalToken = tokenResponse.data.access_token;
      } catch (error) {
        logger.error("Error intercambio code Meta", error.message);
        res.status(500).json({ success: false, error: "Error autorizar Meta" });
        return;
      }
    }
    if (!finalToken) {
      res.status(400).json({ success: false, error: "No se obtuvo access token de Meta" });
      return;
    }
    if (!(await assertWhatsAppCapacityAllowed(req, res))) return;
    const { default: axios } = await import("axios");
    let realPhoneId = String(phoneNumberId || "").trim() || "pending_id";
    let realPhoneName = "WhatsApp Business";
    let realPhoneNumber = "";
    let resolvedWabaId = String(wabaId || "").trim();
    try {
      if (resolvedWabaId && realPhoneId === "pending_id") {
        try {
          const phonesRes = await axios.get(`https://graph.facebook.com/v21.0/${resolvedWabaId}/phone_numbers`, {
            params: { access_token: finalToken, fields: "id,display_phone_number,verified_name" }
          });
          const phones = phonesRes.data?.data || [];
          if (phones.length > 0) {
            realPhoneId = phones[0].id;
            realPhoneName = phones[0].verified_name || "WhatsApp Business";
            realPhoneNumber = phones[0].display_phone_number || "";
          }
        } catch {
        }
      }
      if (realPhoneId === "pending_id") {
        const meRes = await axios.get("https://graph.facebook.com/v21.0/me", {
          params: { access_token: finalToken, fields: "id,name" }
        }).catch(() => null);
        const wabaList = await axios.get("https://graph.facebook.com/v21.0/me/businesses", {
          params: { access_token: finalToken, fields: "owned_whatsapp_business_accounts{id,name}" }
        }).catch(() => null);
        const businesses = wabaList?.data?.data || [];
        for (const biz of businesses) {
          const wabas = biz?.owned_whatsapp_business_accounts?.data || [];
          for (const waba of wabas) {
            try {
              const phonesRes = await axios.get(`https://graph.facebook.com/v21.0/${waba.id}/phone_numbers`, {
                params: { access_token: finalToken, fields: "id,display_phone_number,verified_name" }
              });
              const phones = phonesRes.data?.data || [];
              if (phones.length > 0) {
                resolvedWabaId = resolvedWabaId || waba.id;
                realPhoneId = phones[0].id;
                realPhoneName = phones[0].verified_name || meRes?.data?.name || "WhatsApp Business";
                realPhoneNumber = phones[0].display_phone_number || "";
                break;
              }
            } catch {
            }
          }
          if (realPhoneId !== "pending_id") break;
        }
      } else if (realPhoneId !== "pending_id") {
        try {
          const phoneRes = await axios.get(`https://graph.facebook.com/v21.0/${realPhoneId}`, {
            params: { access_token: finalToken, fields: "id,display_phone_number,verified_name" }
          });
          realPhoneName = phoneRes.data?.verified_name || realPhoneName;
          realPhoneNumber = phoneRes.data?.display_phone_number || "";
        } catch {
        }
      }
    } catch (e) {
      logger.warn("No se pudieron resolver tel\xE9fonos WA", e?.message);
    }
    if (realPhoneId && realPhoneId !== "pending_id") {
      const existingByExternal = await ChannelModel.findAnyByExternalId(realPhoneId, "whatsapp").catch(() => null);
      const currentChannel = await ChannelModel.findOneByType(companyId, "whatsapp", slotId).catch(() => null);
      if (existingByExternal && existingByExternal.id !== currentChannel?.id) {
        await respondAlreadyOpen(res, realPhoneId, companyId, slotId, req.user?.user_id);
        return;
      }
    }
    if (resolvedWabaId) {
      try {
        await axios.post(
          `${WA_GRAPH}/${resolvedWabaId}/subscribed_apps`,
          null,
          { params: { access_token: finalToken } }
        );
      } catch (e) {
        logger.warn("No se pudo suscribir app al WABA", e?.message);
      }
    }
    let registerOk = false;
    let registerError;
    if (realPhoneId && realPhoneId !== "pending_id") {
      const pin = await resolveWhatsAppRegisterPin(companyId, slotId, req.body?.pin);
      const reg = await registerWhatsAppCloudNumber(axios, realPhoneId, finalToken, pin);
      registerOk = reg.ok;
      registerError = reg.error;
    }
    const channels = await ChannelModel.findAll(companyId, slotId);
    const whatsappChannel = channels.find((c) => c.type === "whatsapp");
    const settingsPayload = {
      ...whatsappChannel?.settings || {},
      mode: "easy",
      apiVersion: "v21.0",
      phoneNumber: realPhoneNumber,
      waba_id: resolvedWabaId || whatsappChannel?.settings?.waba_id || null,
      cloud_registered: registerOk,
      ...registerError ? { cloud_register_error: registerError } : {}
    };
    const { query: query2 } = await import("../config/database.js");
    if (whatsappChannel) {
      await query2(
        `UPDATE channels SET access_token = $1, status = 'active', external_id = $2, name = $3, settings = $4, updated_at = NOW() WHERE id = $5`,
        [finalToken, realPhoneId, realPhoneName, settingsPayload, whatsappChannel.id]
      );
    } else {
      await ChannelModel.create({
        type: "whatsapp",
        external_id: realPhoneId,
        access_token: finalToken,
        name: realPhoneName,
        settings: settingsPayload,
        status: "active",
        slot_id: slotId,
        company_id: companyId
      });
    }
    await SettingsModel.set("whatsapp_disabled", "false", "Autodesbloqueo exitoso", companyId, slotId);
    invalidateBotProfileCache("whatsapp", slotId, companyId);
    invalidateIntegStatusCache(companyId, slotId);
    res.json({
      success: true,
      message: registerOk ? "WhatsApp conectado y n\xFAmero registrado en Meta" : "WhatsApp conectado; el n\xFAmero qued\xF3 pendiente de registro en Meta",
      phoneId: realPhoneId,
      registered: registerOk,
      registerError: registerError || null
    });
  } catch (error) {
    logger.error("Error embedded signup", error);
    res.status(500).json({ success: false, error: "Error procesar registro Meta" });
  }
};
const registerWhatsAppPhone = async (req, res) => {
  try {
    const companyId = req.user?.company_id;
    const slotId = req.slotId || "slot-1";
    const channels = await ChannelModel.findAll(companyId, slotId);
    const wa = channels.find((c) => c.type === "whatsapp");
    if (!wa?.access_token || !wa.external_id || wa.external_id === "pending_id") {
      res.status(400).json({
        success: false,
        error: "No hay canal WhatsApp con token y phone_number_id. Conecta primero con el Asistente Meta."
      });
      return;
    }
    const { default: axios } = await import("axios");
    const pin = await resolveWhatsAppRegisterPin(companyId, slotId, req.body?.pin);
    const reg = await registerWhatsAppCloudNumber(axios, String(wa.external_id), String(wa.access_token), pin);
    const { query: query2 } = await import("../config/database.js");
    await query2(
      `UPDATE channels SET settings = COALESCE(settings, '{}'::jsonb) || $1::jsonb, updated_at = NOW() WHERE id = $2`,
      [
        JSON.stringify({
          cloud_registered: reg.ok,
          ...reg.error ? { cloud_register_error: reg.error } : { cloud_register_error: null }
        }),
        wa.id
      ]
    );
    invalidateIntegStatusCache(companyId, slotId);
    invalidateBotProfileCache("whatsapp", slotId, companyId);
    if (!reg.ok) {
      res.status(502).json({ success: false, error: reg.error || "Meta rechaz\xF3 el registro", phoneId: wa.external_id });
      return;
    }
    res.json({ success: true, message: "N\xFAmero registrado en WhatsApp Cloud API", phoneId: wa.external_id });
  } catch (error) {
    logger.error("Error registerWhatsAppPhone", error);
    res.status(500).json({ success: false, error: "Error al registrar el n\xFAmero" });
  }
};
const getGmailConfig = async (req, res) => {
  try {
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    const [clientId, clientSecret, refreshToken, redirectUri, scopes, accountEmail] = await Promise.all([
      SettingsModel.get("gmail_client_id", companyId, slotId),
      SettingsModel.get("gmail_client_secret", companyId, slotId),
      SettingsModel.get("gmail_refresh_token", companyId, slotId),
      SettingsModel.get("gmail_redirect_uri", companyId, slotId),
      SettingsModel.get("gmail_scopes", companyId, slotId),
      SettingsModel.get("gmail_account_email", companyId, slotId)
    ]);
    res.json({
      success: true,
      data: {
        configured: Boolean(clientId && clientSecret),
        connected: Boolean(refreshToken),
        hasClientSecret: Boolean(clientSecret),
        hasRefreshToken: Boolean(refreshToken),
        clientId: clientId || "",
        redirectUri: redirectUri || DEFAULT_GMAIL_REDIRECT_URI,
        scopes: scopes || DEFAULT_GMAIL_SCOPES,
        email: accountEmail || ""
      }
    });
  } catch (error) {
    logger.error("Error al obtener configuraci\xF3n Gmail", error);
    res.status(500).json({ success: false, error: "Error al obtener configuraci\xF3n Gmail" });
  }
};
const saveGmailConfig = async (req, res) => {
  try {
    const { clientId, clientSecret, redirectUri = DEFAULT_GMAIL_REDIRECT_URI, scopes = DEFAULT_GMAIL_SCOPES } = req.body;
    if (!clientId) {
      res.status(400).json({ success: false, error: "clientId requerido" });
      return;
    }
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    await SettingsModel.set("gmail_client_id", clientId, "Gmail Client ID", companyId, slotId);
    await SettingsModel.set("gmail_redirect_uri", redirectUri, "Gmail Redirect URI", companyId, slotId);
    await SettingsModel.set("gmail_scopes", scopes, "Gmail Scopes", companyId, slotId);
    if (clientSecret) await SettingsModel.set("gmail_client_secret", clientSecret, "Gmail Client Secret", companyId, slotId);
    res.json({ success: true });
  } catch (error) {
    logger.error("Error al guardar configuraci\xF3n Gmail", error);
    res.status(500).json({ success: false, error: "Error al guardar configuraci\xF3n Gmail" });
  }
};
const getTwilioConfig = async (req, res) => {
  try {
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    const [accountSid, phoneNumber] = await Promise.all([
      SettingsModel.get("twilio_account_sid", companyId, slotId),
      SettingsModel.get("twilio_phone_number", companyId, slotId)
    ]);
    const hasAuthToken = Boolean(await SettingsModel.get("twilio_auth_token", companyId, slotId));
    res.json({
      success: true,
      data: { accountSid: accountSid || "", phoneNumber: phoneNumber || "", hasAuthToken, connected: Boolean(accountSid && hasAuthToken && phoneNumber) }
    });
  } catch (error) {
    logger.error("Error al obtener config de Twilio", error);
    res.status(500).json({ success: false, error: "Error al obtener config de Twilio" });
  }
};
const saveTwilioConfig = async (req, res) => {
  try {
    const { accountSid, authToken, phoneNumber } = req.body;
    if (!accountSid || !phoneNumber) {
      res.status(400).json({ success: false, error: "accountSid y phoneNumber requeridos" });
      return;
    }
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    await SettingsModel.set("twilio_account_sid", accountSid, "Twilio SID", companyId, slotId);
    await SettingsModel.set("twilio_phone_number", phoneNumber, "Twilio Phone", companyId, slotId);
    if (authToken) await SettingsModel.set("twilio_auth_token", authToken, "Twilio Token", companyId, slotId);
    invalidateBotProfileCache("sms", slotId, companyId);
    res.json({ success: true });
  } catch (error) {
    logger.error("Error al guardar config de Twilio", error);
    res.status(500).json({ success: false, error: "Error al guardar config de Twilio" });
  }
};
const testTwilioConfig = async (req, res) => {
  try {
    const to = String(req.body?.to || "").trim();
    if (!to) {
      res.status(400).json({ success: false, error: "N\xFAmero de destino requerido" });
      return;
    }
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    const text = "Mensaje de prueba desde el CRM \u{1F389}";
    const result = await twilioService.sendSMS(to, text, companyId, slotId);
    const user = await UserModel.findOrCreate({
      phone: to,
      name: to,
      channel: "sms",
      slot_id: slotId,
      company_id: companyId || void 0,
      is_bot_enabled: true
    });
    await MessageModel.create({
      user_id: user.id,
      whatsapp_message_id: result.sid,
      sender: "human",
      type: "text",
      text,
      status: "sent",
      timestamp: /* @__PURE__ */ new Date(),
      company_id: companyId || user.company_id || null,
      slot_id: slotId
    });
    await UserModel.updateLastSeen(user.id);
    if (companyId) invalidateConversationsCache(companyId, slotId, "sms");
    res.json({ success: true, sid: result.sid, userId: user.id });
  } catch (error) {
    logger.error("Error al probar Twilio", error);
    const msg = error?.message || error?.moreInfo || (typeof error === "string" ? error : "Error al probar Twilio");
    res.status(500).json({ success: false, error: msg });
  }
};
const WHATSAPP_SETTINGS_KEYS = [
  "whatsapp_disabled",
  "whatsapp_access_token",
  "whatsapp_phone_number_id",
  "whatsapp_app_secret",
  "whatsapp_verify_token",
  "whatsapp_api_version",
  "whatsapp_verified_name"
];
const disconnectWhatsApp = async (req, res) => {
  try {
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    await Promise.all(
      WHATSAPP_SETTINGS_KEYS.map((key) => SettingsModel.delete(key, companyId, slotId))
    );
    await ChannelModel.deleteByType(companyId, "whatsapp", slotId);
    invalidateBotProfileCache("whatsapp", slotId, companyId);
    invalidateIntegStatusCache(companyId, slotId);
    res.json({ success: true, message: "WhatsApp desconectado" });
  } catch (error) {
    logger.error("Error desconectar WhatsApp", error);
    res.status(500).json({ success: false, error: "Fallo desconexi\xF3n" });
  }
};
const getErpConfig = async (req, res) => {
  try {
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    const [url, erpCompanyId, firebaseApiKey, erpProjectId] = await Promise.all([
      SettingsModel.get("erp_webhook_url", companyId, slotId),
      SettingsModel.get("erp_company_id", companyId, slotId),
      SettingsModel.get("firebase_api_key", companyId, slotId),
      SettingsModel.get("erp_project_id", companyId, slotId)
    ]);
    const companyRes = await query("SELECT iconos_company_id FROM companies WHERE id = $1", [companyId]);
    const dbIconosId = companyRes.rows[0]?.iconos_company_id;
    res.json({
      success: true,
      url: url || "",
      erpCompanyId: erpCompanyId || dbIconosId || companyId,
      firebaseApiKey: firebaseApiKey || "AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA",
      erpProjectId: erpProjectId || "cubic-9dfb1"
    });
  } catch (error) {
    logger.error("Error al obtener config ERP", error);
    res.status(500).json({ success: false, error: "Error al obtener config ERP" });
  }
};
const saveErpConfig = async (req, res) => {
  try {
    const { url, erpCompanyId, firebaseApiKey, erpProjectId } = req.body;
    const slotId = req.slotId || "slot-1";
    const companyId = req.user?.company_id;
    const promises = [];
    if (url !== void 0) promises.push(SettingsModel.set("erp_webhook_url", url || "", "ERP Outbound Webhook URL", companyId, slotId));
    if (erpCompanyId !== void 0) promises.push(SettingsModel.set("erp_company_id", erpCompanyId || "", "ID de Empresa ERP Iconos", companyId, slotId));
    if (firebaseApiKey !== void 0) promises.push(SettingsModel.set("firebase_api_key", firebaseApiKey || "", "Firebase API Key ERP Iconos", companyId, slotId));
    if (erpProjectId !== void 0) promises.push(SettingsModel.set("erp_project_id", erpProjectId || "", "Firebase Project ID ERP Iconos", companyId, slotId));
    await Promise.all(promises);
    res.json({ success: true });
  } catch (error) {
    logger.error("Error al guardar config ERP", error);
    res.status(500).json({ success: false, error: "Error al guardar config ERP" });
  }
};
const getPaymentMethodStatus = async (req, res) => {
  try {
    const companyId = req.user?.company_id;
    const slotId = req.slotId || "slot-1";
    const { listErpMetPagos } = await import("../services/erpMetPagoService.js");
    const force = String(req.query.refresh || "") === "true";
    const { ready, methods, erpId } = await listErpMetPagos(companyId, slotId, { force });
    await SettingsModel.setPaymentMethodReady(ready, companyId, slotId).catch(() => {
    });
    res.json({
      success: true,
      ready,
      count: methods.length,
      methods,
      erpId: erpId || null,
      cobrosUrl: "https://apli-app.com/crm/aplichats",
      message: ready ? `Hay ${methods.length} m\xE9todo(s) Met-pago en el ERP.` : "No hay Met-pago en el ERP. Genera al menos una bolsa de cobro en ApliChats."
    });
  } catch (error) {
    logger.error("Error al obtener estado m\xE9todo de pago", error);
    res.status(500).json({ success: false, error: "Error al obtener estado de m\xE9todo de pago" });
  }
};
const setPaymentMethodStatus = async (req, res) => {
  try {
    const companyId = req.user?.company_id;
    const slotId = req.slotId || "slot-1";
    const { listErpMetPagos } = await import("../services/erpMetPagoService.js");
    const { ready, methods, erpId } = await listErpMetPagos(companyId, slotId, { force: true });
    let finalReady = ready;
    if (!erpId && typeof req.body?.ready === "boolean") {
      finalReady = Boolean(req.body.ready);
    }
    await SettingsModel.setPaymentMethodReady(finalReady, companyId, slotId);
    res.json({
      success: true,
      ready: finalReady,
      count: methods.length,
      methods,
      erpId: erpId || null,
      message: finalReady ? `ERP OK: ${methods.map((m) => m.id).join(", ") || "Met-pago"}` : "A\xFAn no hay Met-pago en el ERP. Genera una bolsa de cobro y pulsa Verificar."
    });
  } catch (error) {
    logger.error("Error al guardar estado m\xE9todo de pago", error);
    res.status(500).json({ success: false, error: "Error al verificar m\xE9todo de pago en ERP" });
  }
};
export {
  connectWhatsApp,
  disconnectWhatsApp,
  embeddedSignupWhatsApp,
  getErpConfig,
  getGmailConfig,
  getIntegrationsStatus,
  getPaymentMethodStatus,
  getTwilioConfig,
  getWhatsAppConfig,
  invalidateIntegStatusCache,
  registerWhatsAppPhone,
  saveErpConfig,
  saveGmailConfig,
  saveTwilioConfig,
  saveWhatsAppConfig,
  setPaymentMethodStatus,
  testTwilioConfig
};
