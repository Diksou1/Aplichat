import axios from "axios";
import { query } from "../config/database.js";
import { SettingsModel } from "../models/Settings.js";
import { logger } from "../utils/logger.js";
const DEFAULT_API_KEY = "AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA";
const DEFAULT_PROJECT = "cubic-9dfb1";
const MET_PAGO_RE = /^Met-pago\d*$/i;
function unwrapFirestoreValue(value) {
  if (value == null) return null;
  if (value.stringValue != null) return value.stringValue;
  if (value.integerValue != null) return Number(value.integerValue);
  if (value.doubleValue != null) return value.doubleValue;
  if (value.booleanValue != null) return value.booleanValue;
  if (value.timestampValue != null) return value.timestampValue;
  if (value.mapValue?.fields) {
    const out = {};
    for (const [k, v] of Object.entries(value.mapValue.fields)) {
      out[k] = unwrapFirestoreValue(v);
    }
    return out;
  }
  if (value.arrayValue?.values) {
    return value.arrayValue.values.map((v) => unwrapFirestoreValue(v));
  }
  return null;
}
function unwrapDocFields(fields) {
  if (!fields) return {};
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = unwrapFirestoreValue(v);
  }
  return out;
}
function isMetPagoId(id) {
  return typeof id === "string" && MET_PAGO_RE.test(id.trim());
}
function nextMetPagoId(used) {
  let n = 1;
  while (used.has(`met-pago${n}`)) n += 1;
  const id = `Met-pago${n}`;
  used.add(id.toLowerCase());
  return id;
}
function extractMetPagosFromCobrosDoc(data) {
  if (!data || typeof data !== "object") return [];
  const found = /* @__PURE__ */ new Map();
  const push = (raw) => {
    const id = String(raw.id || "").trim();
    if (!isMetPagoId(id)) return;
    const key = id.toLowerCase();
    const next = {
      id,
      entityName: String(raw.entityName || "").trim() || id,
      method: raw.method ? String(raw.method) : void 0,
      shortUrl: raw.shortUrl ? String(raw.shortUrl) : void 0,
      longUrl: raw.longUrl ? String(raw.longUrl) : void 0,
      avatarUrl: raw.avatarUrl ? String(raw.avatarUrl) : void 0
    };
    const prev = found.get(key);
    if (!prev) {
      found.set(key, next);
      return;
    }
    found.set(key, {
      id: prev.id,
      entityName: next.entityName || prev.entityName,
      method: next.method || prev.method,
      shortUrl: next.shortUrl || prev.shortUrl,
      longUrl: next.longUrl || prev.longUrl,
      avatarUrl: next.avatarUrl || prev.avatarUrl
    });
  };
  const usedIds = /* @__PURE__ */ new Set();
  const pending = [];
  const queue = (raw) => {
    const explicit = String(raw.id || "").trim();
    const hasLink = !!(raw.shortUrl || raw.longUrl);
    if (!isMetPagoId(explicit) && !hasLink) return;
    if (isMetPagoId(explicit)) usedIds.add(explicit.toLowerCase());
    pending.push(raw);
  };
  const list = Array.isArray(data.metodosPago) ? data.metodosPago : [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    queue({
      id: item.id || item.metPagoId,
      entityName: item.entityName || item.name,
      method: item.method,
      shortUrl: item.shortUrl,
      longUrl: item.longUrl,
      avatarUrl: item.avatarUrl
    });
  }
  const links = data.linksByEntity && typeof data.linksByEntity === "object" ? data.linksByEntity : {};
  for (const [entityKey, entry] of Object.entries(links)) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry;
    queue({
      id: row.metPagoId || row.id,
      entityName: row.entityLabel || row.entityName || entityKey,
      method: row.method,
      shortUrl: row.shortUrl,
      longUrl: row.longUrl,
      avatarUrl: row.avatarUrl
    });
  }
  const mapPago = (data.metPagos && typeof data.metPagos === "object" && !Array.isArray(data.metPagos) ? data.metPagos : null) || (data.metodosPagoMap && typeof data.metodosPagoMap === "object" ? data.metodosPagoMap : null);
  if (mapPago) {
    for (const [k, entry] of Object.entries(mapPago)) {
      const row = entry && typeof entry === "object" ? entry : {};
      queue({
        id: row.metPagoId || row.id,
        entityName: row.entityLabel || row.entityName || k,
        method: row.method,
        shortUrl: row.shortUrl,
        longUrl: row.longUrl,
        avatarUrl: row.avatarUrl
      });
    }
  }
  if (data.shortUrl || data.longUrl || data.metPagoId) {
    queue({
      id: data.metPagoId,
      entityName: data.entityName || data.name,
      method: data.method,
      shortUrl: data.shortUrl,
      longUrl: data.longUrl,
      avatarUrl: data.avatarUrl
    });
  }
  const seen = /* @__PURE__ */ new Set();
  for (const raw of pending) {
    const sig = `${String(raw.entityName || "").toLowerCase()}|${raw.shortUrl || ""}|${raw.longUrl || ""}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    const explicit = String(raw.id || "").trim();
    push({
      ...raw,
      id: isMetPagoId(explicit) ? explicit : nextMetPagoId(usedIds)
    });
  }
  return [...found.values()].sort((a, b) => {
    const na = Number(String(a.id).replace(/\D/g, "")) || 0;
    const nb = Number(String(b.id).replace(/\D/g, "")) || 0;
    return na - nb;
  });
}
async function resolveErpFirestoreIds(companyId, slotId = "slot-1") {
  if (!companyId) return null;
  let dbIconosId;
  let iconosName = "";
  const siblingIds = [];
  try {
    const companyRes = await query(
      "SELECT iconos_company_id, iconos_company_name, name FROM companies WHERE id = $1",
      [companyId]
    );
    dbIconosId = companyRes.rows[0]?.iconos_company_id;
    iconosName = String(companyRes.rows[0]?.iconos_company_name || companyRes.rows[0]?.name || "").trim();
    if (iconosName) {
      const named = await query(
        `SELECT id::text AS id, iconos_company_id
         FROM companies
         WHERE lower(coalesce(iconos_company_name, '')) = lower($1)
            OR lower(name) = lower($1)`,
        [iconosName]
      );
      for (const row of named.rows) {
        if (row.iconos_company_id) siblingIds.push(String(row.iconos_company_id).trim());
        if (row.id) siblingIds.push(String(row.id).trim());
      }
    }
  } catch {
  }
  const fromSettings = (await SettingsModel.get("erp_company_id", companyId, slotId))?.trim() || "";
  const cobrosCompanyId = (await SettingsModel.get("cobros_company_id", companyId, slotId))?.trim() || "";
  const erpIds = [
    ...new Set(
      [fromSettings, dbIconosId?.trim() || "", cobrosCompanyId, companyId.trim(), ...siblingIds].filter(Boolean)
    )
  ];
  if (!erpIds.length) return null;
  const apiKey = (await SettingsModel.get("firebase_api_key", companyId, slotId))?.trim() || process.env.FIREBASE_API_KEY || DEFAULT_API_KEY;
  const projectId = (await SettingsModel.get("erp_project_id", companyId, slotId))?.trim() || process.env.ERP_PROJECT_ID || DEFAULT_PROJECT;
  return { erpIds, apiKey, projectId };
}
async function fetchCobrosAt(projectId, apiKey, erpId) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/companies/${encodeURIComponent(erpId)}/settings/cobros?key=${encodeURIComponent(apiKey)}`;
  const res = await axios.get(url, { timeout: 8e3, validateStatus: () => true });
  if (res.status === 404) return null;
  if (res.status < 200 || res.status >= 300) {
    logger.warn("fetchErpCobrosDoc HTTP", { status: res.status, erpId });
    return null;
  }
  return unwrapDocFields(res.data?.fields);
}
async function fetchErpCobrosDoc(companyId, slotId = "slot-1") {
  const ids = await resolveErpFirestoreIds(companyId, slotId);
  if (!ids) return { erpId: "", data: null };
  try {
    for (const erpId of ids.erpIds) {
      const data = await fetchCobrosAt(ids.projectId, ids.apiKey, erpId);
      if (!data) continue;
      const methods = extractMetPagosFromCobrosDoc(data);
      if (methods.length > 0) return { erpId, data };
      if (data.linksByEntity || data.shortUrl || data.metodosPago) {
        const rest = ids.erpIds.filter((x) => x !== erpId);
        for (const other of rest) {
          const otherData = await fetchCobrosAt(ids.projectId, ids.apiKey, other);
          if (otherData && extractMetPagosFromCobrosDoc(otherData).length > 0) {
            return { erpId: other, data: otherData };
          }
        }
        return { erpId, data };
      }
    }
    return { erpId: ids.erpIds[0] || "", data: null };
  } catch (err) {
    logger.warn("fetchErpCobrosDoc error", { message: err?.message, erpIds: ids.erpIds });
    return { erpId: ids.erpIds[0] || "", data: null };
  }
}
const metPagoCache = /* @__PURE__ */ new Map();
const MET_PAGO_TTL_MS = 45e3;
async function listErpMetPagos(companyId, slotId = "slot-1", opts) {
  const cacheKey = `${companyId || ""}:${slotId}`;
  const cached = metPagoCache.get(cacheKey);
  if (!opts?.force && cached && Date.now() - cached.at < MET_PAGO_TTL_MS) {
    return { ready: cached.ready, methods: cached.methods, erpId: cached.erpId };
  }
  const { erpId, data } = await fetchErpCobrosDoc(companyId, slotId);
  const methods = extractMetPagosFromCobrosDoc(data);
  const ready = methods.length > 0;
  metPagoCache.set(cacheKey, { ready, at: Date.now(), methods, erpId });
  if (ready && companyId && erpId) {
    const saved = (await SettingsModel.get("cobros_company_id", companyId, slotId))?.trim() || "";
    if (saved !== erpId) {
      await SettingsModel.set(
        "cobros_company_id",
        erpId,
        "Empresa de la bolsa, resuelta desde la conexi\xF3n del ERP",
        companyId,
        slotId
      ).catch(() => {
      });
    }
  }
  return { ready, methods, erpId };
}
async function hasErpMetPago(companyId, slotId = "slot-1", opts) {
  try {
    const { ready, erpId } = await listErpMetPagos(companyId, slotId, opts);
    if (erpId) {
      await SettingsModel.setPaymentMethodReady(ready, companyId, slotId).catch(() => {
      });
      return ready;
    }
  } catch (err) {
    logger.warn("hasErpMetPago fallback a flag local", err);
  }
  const v = await SettingsModel.get("payment_method_ready", companyId, slotId);
  return v === "true" || v === "1";
}
export {
  extractMetPagosFromCobrosDoc,
  fetchErpCobrosDoc,
  hasErpMetPago,
  listErpMetPagos
};
