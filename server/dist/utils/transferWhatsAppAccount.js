import axios from "axios";
import { pool, query } from "../config/database.js";
import { logger } from "./logger.js";
async function verifyMetaPhoneToken(phoneNumberId, accessToken) {
  try {
    const [phoneRes, profileRes] = await Promise.all([
      axios.get(`https://graph.facebook.com/v21.0/${phoneNumberId}`, {
        params: { access_token: accessToken, fields: "display_phone_number,verified_name" },
        timeout: 9e3
      }),
      axios.get(`https://graph.facebook.com/v21.0/${phoneNumberId}/whatsapp_business_profile`, {
        params: { access_token: accessToken, fields: "name,profile_picture_url" },
        timeout: 9e3
      }).catch(() => null)
    ]);
    return {
      ok: true,
      displayName: String(
        phoneRes.data?.verified_name || profileRes?.data?.data?.[0]?.name || "WhatsApp Business"
      ),
      phoneNumber: String(phoneRes.data?.display_phone_number || ""),
      avatarUrl: String(profileRes?.data?.data?.[0]?.profile_picture_url || "")
    };
  } catch (e) {
    logger.warn("Token de Meta inv\xE1lido al transferir cuenta", e?.response?.data?.error?.message || e?.message);
    return { ok: false };
  }
}
async function transferWhatsAppAccount(params) {
  const {
    channelId,
    fromCompanyId,
    fromSlotId,
    toCompanyId,
    toSlotId,
    phoneNumberId,
    accessToken,
    appSecret,
    verifyToken,
    apiVersion
  } = params;
  const meta = await verifyMetaPhoneToken(phoneNumberId, accessToken);
  if (!meta.ok) {
    return {
      ok: false,
      code: "INVALID_META_TOKEN",
      error: "El Access Token no es v\xE1lido para este Phone Number ID. Pega el token real de Meta de esa cuenta para abrirla aqu\xED."
    };
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT settings, name FROM channels WHERE id = $1 FOR UPDATE", [
      channelId
    ]);
    const prevSettings = current.rows[0]?.settings || {};
    const safeSecret = (incoming, previous) => incoming && incoming.trim().length >= 8 ? incoming.trim() : previous || "";
    const mergedSettings = {
      ...prevSettings,
      appSecret: safeSecret(appSecret, prevSettings.appSecret),
      verifyToken: safeSecret(verifyToken, prevSettings.verifyToken),
      apiVersion: apiVersion || prevSettings.apiVersion || "v21.0",
      displayName: meta.displayName,
      phoneNumber: meta.phoneNumber,
      ...meta.avatarUrl ? { avatarUrl: meta.avatarUrl } : {},
      transferredFromCompanyId: fromCompanyId,
      transferredAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await client.query(
      `UPDATE channels
       SET company_id = $1, slot_id = $2, external_id = $3, access_token = $4,
           name = $5, settings = $6::jsonb, status = 'active', updated_at = NOW()
       WHERE id = $7`,
      [
        toCompanyId,
        toSlotId,
        phoneNumberId,
        accessToken,
        meta.displayName || current.rows[0]?.name || "WhatsApp Business",
        JSON.stringify(mergedSettings),
        channelId
      ]
    );
    const waUsers = await client.query(
      `SELECT id FROM users
       WHERE company_id = $1 AND slot_id = $2 AND lower(COALESCE(channel, '')) = 'whatsapp'`,
      [fromCompanyId, fromSlotId]
    );
    const sourceIds = waUsers.rows.map((r) => r.id);
    let removedDuplicateMessages = 0;
    if (sourceIds.length > 0) {
      const dupRes = await client.query(
        `DELETE FROM messages m USING messages t
         WHERE m.user_id = ANY($1::uuid[]) AND m.company_id = $2 AND m.slot_id = $3
           AND t.whatsapp_message_id = m.whatsapp_message_id AND t.id <> m.id`,
        [sourceIds, fromCompanyId, fromSlotId]
      );
      removedDuplicateMessages = dupRes.rowCount || 0;
    }
    const overlaps = await client.query(
      `SELECT s.id AS source_id, t.id AS target_id
       FROM users s
       JOIN users t
         ON t.phone = s.phone AND t.channel = s.channel AND t.slot_id = $5
       WHERE s.id = ANY($1::uuid[])
         AND s.company_id = $2 AND s.slot_id = $3
         AND t.company_id = $4`,
      [sourceIds, fromCompanyId, fromSlotId, toCompanyId, toSlotId]
    );
    const overlapMap = new Map(
      overlaps.rows.map((r) => [String(r.source_id), String(r.target_id)])
    );
    for (const [sourceId, targetId] of overlapMap.entries()) {
      await client.query(
        `UPDATE messages SET user_id = $1, company_id = $2, slot_id = $3 WHERE user_id = $4`,
        [targetId, toCompanyId, toSlotId, sourceId]
      );
      await client.query(`DELETE FROM users WHERE id = $1`, [sourceId]);
    }
    const remainingIds = sourceIds.filter((id) => !overlapMap.has(id));
    let movedMessages = 0;
    let movedUsers = 0;
    if (remainingIds.length > 0) {
      const mRes = await client.query(
        `UPDATE messages SET company_id = $1, slot_id = $2 WHERE user_id = ANY($3::uuid[])`,
        [toCompanyId, toSlotId, remainingIds]
      );
      movedMessages = mRes.rowCount || 0;
      const uRes = await client.query(
        `UPDATE users SET company_id = $1, slot_id = $2 WHERE id = ANY($3::uuid[])`,
        [toCompanyId, toSlotId, remainingIds]
      );
      movedUsers = uRes.rowCount || 0;
    }
    await client.query("COMMIT");
    logger.info("Cuenta WhatsApp trasladada entre empresas", {
      phoneNumberId,
      fromCompanyId,
      toCompanyId,
      movedUsers,
      mergedUsers: overlapMap.size,
      movedMessages,
      removedDuplicateMessages
    });
    return {
      ok: true,
      displayName: meta.displayName,
      phoneNumber: meta.phoneNumber,
      movedUsers,
      movedMessages
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => void 0);
    logger.error("Error al trasladar cuenta WhatsApp", error);
    const detail = error?.code && typeof error?.detail === "string" ? ` (${error.code}: ${error.detail.slice(0, 160)})` : error?.code ? ` (${error.code})` : "";
    return {
      ok: false,
      code: error?.code || "TRANSFER_FAILED",
      error: `No se pudo abrir la cuenta en tu empresa${detail}.`
    };
  } finally {
    client.release();
  }
}
async function logPreviousChannelOwner(channelId) {
  await query(
    `UPDATE channels SET settings = COALESCE(settings, '{}'::jsonb) || jsonb_build_object('previous_owner_logged_at', NOW()::text)
     WHERE id = $1`,
    [channelId]
  ).catch(() => void 0);
}
export {
  logPreviousChannelOwner,
  transferWhatsAppAccount,
  verifyMetaPhoneToken
};
