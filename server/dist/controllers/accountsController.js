import jwt from "jsonwebtoken";
import { query } from "../config/database.js";
import { logger } from "../utils/logger.js";
import { INCLUDED_ACCOUNTS_PER_CHANNEL } from "../utils/ecosystemPricing.js";
const getJwtSecret = () => process.env.JWT_SECRET || "fallback_secret_for_dev_only_change_this";
async function enrichWhatsAppAccount(row) {
  const settings = row.settings || {};
  let name = String(row.name || settings.displayName || "WhatsApp Business").trim();
  let phoneNumber = String(settings.phoneNumber || settings.display_phone_number || "").trim();
  let avatar = String(settings.avatarUrl || settings.profile_picture_url || "").trim();
  const phoneId = String(row.external_id || "").trim();
  const token = String(row.access_token || "").trim();
  if (token && phoneId && (!phoneNumber || !avatar || name === "WhatsApp Business")) {
    try {
      const { default: axios } = await import("axios");
      const [phoneRes, profileRes] = await Promise.all([
        axios.get(`https://graph.facebook.com/v21.0/${phoneId}`, {
          params: { access_token: token, fields: "display_phone_number,verified_name" },
          timeout: 3500
        }).catch(() => null),
        axios.get(`https://graph.facebook.com/v21.0/${phoneId}/whatsapp_business_profile`, {
          params: { access_token: token, fields: "name,profile_picture_url" },
          timeout: 3500
        }).catch(() => null)
      ]);
      name = String(
        phoneRes?.data?.verified_name || profileRes?.data?.data?.[0]?.name || name
      ).trim();
      phoneNumber = String(phoneRes?.data?.display_phone_number || phoneNumber).trim();
      avatar = String(profileRes?.data?.data?.[0]?.profile_picture_url || avatar).trim();
      if (name || phoneNumber || avatar) {
        await query(
          `UPDATE channels SET settings = COALESCE(settings, '{}'::jsonb) || $1::jsonb,
                               name = COALESCE(NULLIF($2, ''), name)
           WHERE company_id = $3 AND slot_id = $4 AND type = 'whatsapp'`,
          [
            JSON.stringify({
              ...name ? { displayName: name } : {},
              ...phoneNumber ? { phoneNumber } : {},
              ...avatar ? { avatarUrl: avatar } : {}
            }),
            name,
            row.company_id,
            row.slot_id
          ]
        ).catch(() => void 0);
      }
    } catch {
    }
  }
  if (!avatar) {
    avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      name || "WhatsApp"
    )}&background=00a884&color=fff&size=128`;
  }
  return { name: name || "WhatsApp Business", phoneNumber, avatar };
}
const ACCOUNTS_SQL = `
  SELECT c.company_id, c.slot_id, c.external_id, c.name, c.settings, c.access_token,
         COALESCE(co.iconos_company_name, co.name, 'Empresa') AS company_name,
         EXISTS (
           SELECT 1 FROM system_users su
           WHERE su.company_id = c.company_id AND lower(su.email) = $1 AND COALESCE(su.activo, true) = true
         ) AS has_access
  FROM channels c
  LEFT JOIN companies co ON co.id = c.company_id
  WHERE c.type = 'whatsapp'
    AND c.status = 'active'
    AND c.external_id IS NOT NULL
    AND c.external_id <> ''
    AND c.external_id <> 'pending_id'
    AND c.access_token IS NOT NULL
    AND c.access_token <> ''
`;
async function getUserEmail(userId) {
  if (!userId) return "";
  const r = await query("SELECT lower(email) AS email FROM system_users WHERE id = $1 LIMIT 1", [
    userId
  ]).catch(() => ({ rows: [] }));
  return String(r.rows?.[0]?.email || "").trim();
}
function toPublicAccount(row, profile, opts) {
  const sameCompany = row.company_id === opts.currentCompanyId;
  return {
    id: `${row.company_id}:${row.slot_id}`,
    companyId: row.company_id,
    companyName: row.company_name || "Empresa",
    slotId: row.slot_id,
    channel: "whatsapp",
    externalId: row.external_id,
    name: profile.name,
    phoneNumber: profile.phoneNumber,
    avatar: profile.avatar,
    status: "abierta",
    isCurrent: sameCompany && row.slot_id === opts.currentSlotId,
    isCurrentCompany: sameCompany,
    switchable: sameCompany || Boolean(row.has_access),
    billingMode: opts.billingMode
  };
}
const listAccounts = async (req, res) => {
  try {
    const currentCompanyId = String(req.user?.company_id || "").trim();
    const currentSlotId = String(req.slotId || "slot-1");
    const email = await getUserEmail(req.user?.user_id);
    const result = await query(
      `${ACCOUNTS_SQL}
       AND (
         c.company_id = $2
         OR ($1 <> '' AND EXISTS (
           SELECT 1 FROM system_users su2
           WHERE su2.company_id = c.company_id AND lower(su2.email) = $1 AND COALESCE(su2.activo, true) = true
         ))
       )
       ORDER BY (c.company_id = $2) DESC, c.slot_id ASC`,
      [email, currentCompanyId]
    );
    const rows = result.rows || [];
    const seenByCompany = /* @__PURE__ */ new Map();
    const accounts = [];
    for (const row of rows) {
      const idx = seenByCompany.get(row.company_id) || 0;
      seenByCompany.set(row.company_id, idx + 1);
      const profile = await enrichWhatsAppAccount(row);
      accounts.push(
        toPublicAccount(row, profile, {
          currentCompanyId,
          currentSlotId,
          billingMode: idx < INCLUDED_ACCOUNTS_PER_CHANNEL ? "incluido" : "consumo"
        })
      );
    }
    res.json({
      current: { companyId: currentCompanyId, slotId: currentSlotId, email },
      accounts
    });
  } catch (error) {
    logger.error("Error al listar cuentas abiertas", error);
    res.status(500).json({ error: "Error al listar cuentas abiertas" });
  }
};
const getAccountByPhone = async (req, res) => {
  try {
    const phoneNumberId = String(req.params.phoneNumberId || "").trim();
    if (!phoneNumberId) {
      res.status(400).json({ error: "Phone Number ID requerido" });
      return;
    }
    const currentCompanyId = String(req.user?.company_id || "").trim();
    const currentSlotId = String(req.slotId || "slot-1");
    const email = await getUserEmail(req.user?.user_id);
    const result = await query(`${ACCOUNTS_SQL} AND c.external_id = $2 LIMIT 1`, [
      email,
      phoneNumberId
    ]);
    const row = (result.rows || [])[0];
    if (!row) {
      res.json({ found: false, alreadyOpen: false });
      return;
    }
    const profile = await enrichWhatsAppAccount(row);
    const account = toPublicAccount(row, profile, {
      currentCompanyId,
      currentSlotId,
      billingMode: "incluido"
    });
    res.json({
      found: true,
      alreadyOpen: true,
      switchable: account.switchable,
      account: {
        ...account,
        companyName: account.switchable ? account.companyName : "Otra empresa del CRM",
        companyId: account.switchable ? account.companyId : void 0,
        slotId: account.switchable ? account.slotId : void 0
      }
    });
  } catch (error) {
    logger.error("Error al consultar cuenta por tel\xE9fono", error);
    res.status(500).json({ error: "Error al consultar cuenta" });
  }
};
async function describeAccountConflict(phoneNumberId, currentCompanyId, currentSlotId, userEmail = "") {
  const result = await query(`${ACCOUNTS_SQL} AND c.external_id = $2 LIMIT 1`, [
    String(userEmail || "").trim().toLowerCase(),
    String(phoneNumberId || "").trim()
  ]).catch(() => ({ rows: [] }));
  const row = (result.rows || [])[0];
  if (!row) return null;
  const profile = await enrichWhatsAppAccount(row);
  const sameCompany = row.company_id === String(currentCompanyId);
  const switchable = sameCompany || Boolean(row.has_access);
  return {
    alreadyOpen: true,
    switchable,
    account: {
      id: `${row.company_id}:${row.slot_id}`,
      companyId: switchable ? row.company_id : void 0,
      companyName: switchable ? row.company_name || "Empresa" : "Otra empresa del CRM",
      slotId: switchable ? row.slot_id : void 0,
      externalId: row.external_id,
      name: profile.name,
      phoneNumber: profile.phoneNumber,
      avatar: profile.avatar,
      isCurrent: sameCompany && row.slot_id === String(currentSlotId || "slot-1"),
      switchable
    }
  };
}
const switchAccount = async (req, res) => {
  try {
    const targetCompanyId = String(req.body?.companyId || "").trim();
    const targetSlotId = String(req.body?.slotId || "slot-1").trim() || "slot-1";
    const currentEmail = await getUserEmail(req.user?.user_id);
    if (!targetCompanyId || !currentEmail) {
      res.status(400).json({ error: "Cuenta destino no v\xE1lida" });
      return;
    }
    const found = await query(
      `SELECT id, email, name, role, company_id
       FROM system_users
       WHERE company_id = $1 AND lower(email) = $2 AND COALESCE(activo, true) = true
       ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END LIMIT 1`,
      [targetCompanyId, currentEmail]
    );
    const targetUser = found.rows[0];
    if (!targetUser) {
      res.status(403).json({
        error: "Tu correo no tiene acceso a esa empresa. Inicia sesi\xF3n con la cuenta due\xF1a de ese n\xFAmero o descon\xE9ctala all\xED primero."
      });
      return;
    }
    const token = jwt.sign(
      { user_id: targetUser.id, role: targetUser.role, company_id: targetUser.company_id },
      getJwtSecret(),
      { expiresIn: "30d" }
    );
    const comp = await query(
      "SELECT id, COALESCE(iconos_company_name, name) AS name FROM companies WHERE id = $1 LIMIT 1",
      [targetCompanyId]
    ).catch(() => ({ rows: [] }));
    res.json({
      success: true,
      token,
      user: {
        id: targetUser.id,
        email: targetUser.email,
        name: targetUser.name,
        role: targetUser.role,
        company_id: targetUser.company_id
      },
      company: comp.rows[0] || { id: targetCompanyId, name: "Empresa" },
      slotId: targetSlotId
    });
  } catch (error) {
    logger.error("Error al cambiar de cuenta", error);
    res.status(500).json({ error: "Error al cambiar de cuenta" });
  }
};
export {
  describeAccountConflict,
  getAccountByPhone,
  listAccounts,
  switchAccount
};
