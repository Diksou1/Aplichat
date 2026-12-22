/**
 * Asistente de Deudas — recibe ventas/pagos de PIX y gestiona cobros, cuotas, servicios y mora.
 */
import axios from 'axios';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { UserModel } from '../models/User.js';
import { logger } from '../utils/logger.js';
import { syncKanbanLabel } from './kanbanLabelService.js';
import { getWhatsAppService } from './whatsappService.js';
import { sendMetaTextMessage, sendTelegramTextMessage } from '../controllers/messagesController.js';
import { twilioService } from './twilioService.js';

const DEFAULT_API_KEY = 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
const DEFAULT_PROJECT = 'cubic-9dfb1';
const REMINDER_DAYS_BEFORE = 3;

export type DebtPlan = 'diario' | 'mensual' | 'anual' | 'unico' | 'indefinido';
export type DebtTipo = 'venta' | 'servicio' | 'prestamo';
export type DebtEstado =
  | 'activa'
  | 'al_dia'
  | 'pendiente'
  | 'moroso'
  | 'cerrada'
  | 'servicio_activo'
  | 'servicio_pausado';

export type PixDebtEvent = {
  event: 'sale' | 'payment' | 'stop_service' | 'no_payment';
  companyId?: string;
  crmCompanyId?: string;
  erpCompanyId?: string;
  userId?: string;
  phone?: string;
  channel?: string;
  chatAccountId?: string;
  nombre?: string;
  apellidos?: string;
  dni?: string;
  ruc?: string;
  total?: number;
  montoPago?: number;
  /** completo | parcial | cuota — lo informa PIX */
  pagoTipo?: 'completo' | 'parcial' | 'cuota';
  /** venta | servicio | prestamo */
  tipoOperacion?: DebtTipo;
  plan?: DebtPlan;
  numCuotas?: number;
  montoCuota?: number;
  orderId?: string;
  uniqueId?: string;
  dueDate?: string;
  nota?: string;
  paid?: boolean;
};

type DebtDoc = {
  id: string;
  nombre: string;
  apellidos: string;
  dni: string;
  ruc: string;
  telefono: string;
  canal: string;
  chatAccountId: string;
  crmUserId: string;
  total: number;
  pagado: number;
  falta: number;
  tipo: DebtTipo;
  plan: DebtPlan;
  numCuotas: number;
  cuotasPagadas: number;
  montoCuota: number;
  pagoTipoUltimo: string;
  proximoVencimiento: string;
  reminderStartedAt: string;
  estado: DebtEstado;
  orderId: string;
  source: string;
  companyId: string;
  erpCompanyId: string;
  nota: string;
  pagos: Array<{ id: string; monto: number; fecha: string; nota: string; uniqueId?: string }>;
  recordatorios: Array<{ at: string; due: string; channel: string }>;
  pixPaidCurrentPeriod: boolean;
  createdAt: string;
  updatedAt: string;
};

function unwrapValue(value: any): any {
  if (value == null) return null;
  if (value.stringValue != null) return value.stringValue;
  if (value.integerValue != null) return Number(value.integerValue);
  if (value.doubleValue != null) return value.doubleValue;
  if (value.booleanValue != null) return value.booleanValue;
  if (value.timestampValue != null) return value.timestampValue;
  if (value.mapValue?.fields) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value.mapValue.fields)) out[k] = unwrapValue(v);
    return out;
  }
  if (value.arrayValue?.values) return value.arrayValue.values.map((v: any) => unwrapValue(v));
  return null;
}

function wrapFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (v === null) {
      fields[k] = { nullValue: null };
      continue;
    }
    if (typeof v === 'string') fields[k] = { stringValue: v };
    else if (typeof v === 'number') fields[k] = { doubleValue: v };
    else if (typeof v === 'boolean') fields[k] = { booleanValue: v };
    else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map((item) =>
            typeof item === 'object' && item
              ? { mapValue: { fields: wrapFields(item) } }
              : typeof item === 'number'
                ? { doubleValue: item }
                : { stringValue: String(item) }
          ),
        },
      };
    } else if (typeof v === 'object') {
      fields[k] = { mapValue: { fields: wrapFields(v) } };
    }
  }
  return fields;
}

async function resolveErpIds(companyId?: string, slotId = 'slot-1') {
  if (!companyId) return null;
  let dbIconosId = '';
  try {
    const companyRes = await query('SELECT iconos_company_id FROM companies WHERE id = $1', [companyId]);
    dbIconosId = String(companyRes.rows[0]?.iconos_company_id || '').trim();
  } catch {
    /* ignore */
  }
  const fromSettings = (await SettingsModel.get('erp_company_id', companyId, slotId))?.trim() || '';
  const cobrosCompanyId = (await SettingsModel.get('cobros_company_id', companyId, slotId))?.trim() || '';
  const erpIds = [...new Set([fromSettings, dbIconosId, cobrosCompanyId, companyId.trim()].filter(Boolean))];
  const apiKey =
    (await SettingsModel.get('firebase_api_key', companyId, slotId))?.trim() ||
    process.env.FIREBASE_API_KEY ||
    DEFAULT_API_KEY;
  const projectId =
    (await SettingsModel.get('erp_project_id', companyId, slotId))?.trim() ||
    process.env.ERP_PROJECT_ID ||
    DEFAULT_PROJECT;
  return { erpIds, apiKey, projectId, erpId: erpIds[0] || companyId };
}

function addDays(isoOrDate: string | Date, days: number): string {
  const d = new Date(isoOrDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function nextDueFromPlan(plan: DebtPlan, from = new Date()): string {
  const d = new Date(from);
  if (plan === 'diario') d.setDate(d.getDate() + 1);
  else if (plan === 'anual') d.setFullYear(d.getFullYear() + 1);
  else if (plan === 'unico') d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1); // mensual | indefinido
  return d.toISOString().slice(0, 10);
}

function debtIdFor(orderId: string | undefined, phone: string, unique?: string): string {
  const base = String(orderId || unique || `${phone}_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80);
  return `d_${base}`;
}

async function patchDebtDoc(
  projectId: string,
  apiKey: string,
  erpId: string,
  debtId: string,
  data: Record<string, any>
): Promise<boolean> {
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/companies/${encodeURIComponent(erpId)}/deudas_asistente/` +
    `${encodeURIComponent(debtId)}?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await axios.patch(
      url,
      { fields: wrapFields(data) },
      { timeout: 12000, validateStatus: () => true }
    );
    if (res.status >= 200 && res.status < 300) return true;
    // fallback create
    const createUrl =
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
      `/databases/(default)/documents/companies/${encodeURIComponent(erpId)}/deudas_asistente` +
      `?documentId=${encodeURIComponent(debtId)}&key=${encodeURIComponent(apiKey)}`;
    const created = await axios.post(
      createUrl,
      { fields: wrapFields(data) },
      { timeout: 12000, validateStatus: () => true }
    );
    return created.status >= 200 && created.status < 300;
  } catch (err: any) {
    logger.warn('debtAssistant: firestore write failed', { message: err?.message, debtId });
    return false;
  }
}

async function getDebtDoc(
  projectId: string,
  apiKey: string,
  erpId: string,
  debtId: string
): Promise<DebtDoc | null> {
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/companies/${encodeURIComponent(erpId)}/deudas_asistente/` +
    `${encodeURIComponent(debtId)}?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await axios.get(url, { timeout: 8000, validateStatus: () => true });
    if (res.status !== 200 || !res.data?.fields) return null;
    const raw: Record<string, any> = {};
    for (const [k, v] of Object.entries(res.data.fields)) raw[k] = unwrapValue(v);
    return { id: debtId, ...raw } as DebtDoc;
  } catch {
    return null;
  }
}

async function listOpenDebts(
  projectId: string,
  apiKey: string,
  erpId: string
): Promise<DebtDoc[]> {
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/companies/${encodeURIComponent(erpId)}/deudas_asistente` +
    `?pageSize=200&key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await axios.get(url, { timeout: 12000, validateStatus: () => true });
    if (res.status !== 200) return [];
    const docs = Array.isArray(res.data?.documents) ? res.data.documents : [];
    return docs.map((doc: any) => {
      const id = String(doc.name || '').split('/').pop() || '';
      const raw: Record<string, any> = {};
      for (const [k, v] of Object.entries(doc.fields || {})) raw[k] = unwrapValue(v);
      return { id, ...raw } as DebtDoc;
    });
  } catch {
    return [];
  }
}

async function markKanban(userId: string | undefined, status: 'debtor' | 'paid' | 'pending_payment' | 'moroso') {
  if (!userId) return;
  try {
    await UserModel.update(userId, { kanban_status: status as any });
    await syncKanbanLabel(userId, status);
  } catch (err) {
    logger.warn('debtAssistant: kanban update failed', err);
  }
}

async function sendReminderToUser(user: any, text: string): Promise<boolean> {
  try {
    const channel = String(user.channel || 'whatsapp').toLowerCase();
    const slotId = user.slot_id || 'slot-1';
    const recipientId = String(user.phone || '').trim();
    if (!recipientId) return false;
    if (channel === 'whatsapp' || channel === 'wa') {
      const wa = await getWhatsAppService(user.company_id, slotId);
      await wa.sendTextMessage(recipientId, text);
      return true;
    }
    if (channel === 'instagram' || channel === 'messenger') {
      await sendMetaTextMessage(recipientId, text, channel, user.company_id, slotId);
      return true;
    }
    if (channel === 'telegram') {
      await sendTelegramTextMessage(recipientId, text, undefined, user.company_id, slotId);
      return true;
    }
    if (channel === 'sms') {
      await twilioService.sendSMS(recipientId, text, user.company_id, slotId);
      return true;
    }
  } catch (err) {
    logger.warn('debtAssistant: reminder send failed', err);
  }
  return false;
}

function buildSaleDebt(ev: PixDebtEvent, erpId: string, crmCompanyId: string): DebtDoc {
  const now = new Date().toISOString();
  const total = Math.max(0, Number(ev.total) || 0);
  const tipo: DebtTipo = ev.tipoOperacion || 'venta';
  let plan: DebtPlan = ev.plan || 'unico';
  if (tipo === 'servicio') plan = 'indefinido';
  const numCuotas = Math.max(0, Number(ev.numCuotas) || (plan === 'unico' || plan === 'indefinido' ? 0 : 1));
  const montoCuota =
    Number(ev.montoCuota) || (numCuotas > 0 ? Number((total / numCuotas).toFixed(2)) : total);
  const id = debtIdFor(ev.orderId, String(ev.phone || 'sin_tel'), ev.uniqueId);
  const nombre = String(ev.nombre || '').trim() || 'Cliente';
  return {
    id,
    nombre,
    apellidos: String(ev.apellidos || '').trim(),
    dni: String(ev.dni || '').trim(),
    ruc: String(ev.ruc || '').trim(),
    telefono: String(ev.phone || '').trim(),
    canal: String(ev.channel || 'whatsapp').trim(),
    chatAccountId: String(ev.chatAccountId || ev.phone || '').trim(),
    crmUserId: String(ev.userId || '').trim(),
    total,
    pagado: 0,
    falta: total,
    tipo,
    plan,
    numCuotas,
    cuotasPagadas: 0,
    montoCuota,
    pagoTipoUltimo: '',
    proximoVencimiento: ev.dueDate || nextDueFromPlan(plan === 'indefinido' ? 'mensual' : plan),
    reminderStartedAt: '',
    estado: tipo === 'servicio' ? 'servicio_activo' : 'pendiente',
    orderId: String(ev.orderId || '').trim(),
    source: 'pix',
    companyId: crmCompanyId,
    erpCompanyId: erpId,
    nota: String(ev.nota || '').trim(),
    pagos: [],
    recordatorios: [],
    pixPaidCurrentPeriod: false,
    createdAt: now,
    updatedAt: now,
  };
}

/** PIX / catálogo: alta de deuda por venta, servicio o préstamo */
export async function ingestPixSale(ev: PixDebtEvent): Promise<{ ok: boolean; debtId?: string; reason?: string }> {
  const crmCompanyId = String(ev.crmCompanyId || ev.companyId || '').trim();
  if (!crmCompanyId) return { ok: false, reason: 'companyId requerido' };
  const total = Number(ev.total);
  if (!(total > 0)) return { ok: false, reason: 'total requerido' };

  const ids = await resolveErpIds(crmCompanyId);
  if (!ids?.erpId) return { ok: false, reason: 'sin erp company' };

  const debt = buildSaleDebt(ev, ids.erpId, crmCompanyId);
  const ok = await patchDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debt.id, debt);
  if (!ok) return { ok: false, reason: 'no se pudo guardar en Firestore' };

  await markKanban(ev.userId, 'pending_payment');
  logger.info('debtAssistant: venta registrada', {
    debtId: debt.id,
    total: debt.total,
    tipo: debt.tipo,
    plan: debt.plan,
    phone: debt.telefono,
  });
  return { ok: true, debtId: debt.id };
}

/** PIX informa pago (completo / parcial / cuota) o que NO pagó */
export async function ingestPixPayment(ev: PixDebtEvent): Promise<{ ok: boolean; reason?: string }> {
  const crmCompanyId = String(ev.crmCompanyId || ev.companyId || '').trim();
  const ids = await resolveErpIds(crmCompanyId);
  if (!ids?.erpId) return { ok: false, reason: 'sin erp company' };

  const phone = String(ev.phone || '').trim();
  let debt: DebtDoc | null = null;
  if (ev.orderId) {
    debt = await getDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debtIdFor(ev.orderId, phone, ev.uniqueId));
  }
  if (!debt && phone) {
    const all = await listOpenDebts(ids.projectId, ids.apiKey, ids.erpId);
    debt =
      all
        .filter((d) => d.telefono === phone && d.estado !== 'cerrada' && d.estado !== 'servicio_pausado')
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0] || null;
  }
  if (!debt) return { ok: false, reason: 'deuda no encontrada' };

  if (ev.event === 'no_payment' || ev.paid === false) {
    debt.pixPaidCurrentPeriod = false;
    debt.updatedAt = new Date().toISOString();
    const due = debt.proximoVencimiento || todayISO();
    if (due < todayISO()) {
      debt.estado = 'moroso';
      await markKanban(debt.crmUserId || ev.userId, 'moroso');
    }
    await patchDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debt.id, debt);
    return { ok: true };
  }

  const monto = Math.max(0, Number(ev.montoPago) || 0);
  if (!(monto > 0) && ev.pagoTipo !== 'completo') return { ok: false, reason: 'montoPago requerido' };

  const payAmount = ev.pagoTipo === 'completo' ? Number(debt.falta) || monto : monto;
  const now = new Date().toISOString();
  const pagos = Array.isArray(debt.pagos) ? debt.pagos.slice() : [];
  if (ev.uniqueId && pagos.some((p) => p.uniqueId === ev.uniqueId)) {
    return { ok: true }; // idempotent
  }
  pagos.push({
    id: `p_${Date.now().toString(36)}`,
    monto: payAmount,
    fecha: now.slice(0, 10),
    nota: ev.pagoTipo || 'pago',
    uniqueId: ev.uniqueId,
  });

  const pagado = Math.min(Number(debt.total) || 0, (Number(debt.pagado) || 0) + payAmount);
  const falta = Math.max(0, (Number(debt.total) || 0) - pagado);
  let cuotasPagadas = Number(debt.cuotasPagadas) || 0;
  if (ev.pagoTipo === 'cuota' || debt.plan === 'diario' || debt.plan === 'mensual' || debt.plan === 'anual') {
    cuotasPagadas += 1;
  }

  debt.pagos = pagos;
  debt.pagado = pagado;
  debt.falta = falta;
  debt.cuotasPagadas = cuotasPagadas;
  debt.pagoTipoUltimo = ev.pagoTipo || '';
  debt.pixPaidCurrentPeriod = true;
  debt.updatedAt = now;
  debt.reminderStartedAt = '';

  if (falta <= 0.009 && debt.tipo !== 'servicio') {
    debt.estado = 'cerrada';
    debt.falta = 0;
    await markKanban(debt.crmUserId || ev.userId, 'paid');
  } else if (debt.tipo === 'servicio') {
    debt.estado = 'servicio_activo';
    debt.pixPaidCurrentPeriod = true;
    debt.proximoVencimiento = nextDueFromPlan('mensual');
    await markKanban(debt.crmUserId || ev.userId, 'paid');
  } else {
    debt.estado = 'al_dia';
    debt.proximoVencimiento = nextDueFromPlan(debt.plan === 'indefinido' ? 'mensual' : debt.plan);
    debt.pixPaidCurrentPeriod = false; // next period unpaid until PIX says so
    await markKanban(debt.crmUserId || ev.userId, falta > 0 ? 'debtor' : 'paid');
  }

  await patchDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debt.id, debt);
  logger.info('debtAssistant: pago registrado', {
    debtId: debt.id,
    monto: payAmount,
    falta: debt.falta,
    cuotasPagadas: debt.cuotasPagadas,
  });
  return { ok: true };
}

/** PIX: cliente detiene servicio (ej. internet) → parar cobros mensuales */
export async function ingestStopService(ev: PixDebtEvent): Promise<{ ok: boolean; reason?: string }> {
  const crmCompanyId = String(ev.crmCompanyId || ev.companyId || '').trim();
  const ids = await resolveErpIds(crmCompanyId);
  if (!ids?.erpId) return { ok: false, reason: 'sin erp company' };
  const phone = String(ev.phone || '').trim();
  const all = await listOpenDebts(ids.projectId, ids.apiKey, ids.erpId);
  const debt =
    all.find(
      (d) =>
        d.tipo === 'servicio' &&
        (d.telefono === phone || (ev.orderId && d.orderId === ev.orderId)) &&
        d.estado === 'servicio_activo'
    ) || null;
  if (!debt) return { ok: false, reason: 'servicio no encontrado' };
  debt.estado = 'servicio_pausado';
  debt.updatedAt = new Date().toISOString();
  debt.nota = [debt.nota, 'Servicio detenido por PIX'].filter(Boolean).join(' · ');
  await patchDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debt.id, debt);
  logger.info('debtAssistant: servicio pausado', { debtId: debt.id });
  return { ok: true };
}

/** Recordatorios: desde 3 días antes del vencimiento, si PIX no notificó pago */
export async function runDebtReminders(companyId?: string): Promise<{ checked: number; sent: number; morosos: number }> {
  const stats = { checked: 0, sent: 0, morosos: 0 };
  let companyIds: string[] = [];
  if (companyId) companyIds = [companyId];
  else {
    try {
      const res = await query(`SELECT id FROM companies WHERE status = 'active' LIMIT 50`);
      companyIds = res.rows.map((r: any) => r.id);
    } catch {
      return stats;
    }
  }

  const today = todayISO();
  for (const cid of companyIds) {
    const ids = await resolveErpIds(cid);
    if (!ids?.erpId) continue;
    const debts = await listOpenDebts(ids.projectId, ids.apiKey, ids.erpId);
    for (const debt of debts) {
      if (debt.estado === 'cerrada' || debt.estado === 'servicio_pausado') continue;
      if (!(Number(debt.falta) > 0) && debt.tipo !== 'servicio') continue;
      stats.checked++;

      const due = String(debt.proximoVencimiento || '').slice(0, 10);
      if (!due) continue;

      // Mora: pasó la fecha y PIX no confirmó pago del periodo
      if (due < today && !debt.pixPaidCurrentPeriod) {
        if (debt.estado !== 'moroso') {
          debt.estado = 'moroso';
          debt.updatedAt = new Date().toISOString();
          await patchDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debt.id, debt);
          await markKanban(debt.crmUserId, 'moroso');
          stats.morosos++;
          logger.warn('debtAssistant: cliente moroso', {
            debtId: debt.id,
            phone: debt.telefono,
            due,
          });
        }
        continue;
      }

      // Ventana de recordatorio: 3 días antes hasta el día acordado
      const start = addDays(due, -REMINDER_DAYS_BEFORE);
      if (today < start || today > due) continue;
      if (debt.pixPaidCurrentPeriod) continue;

      const alreadyToday = (debt.recordatorios || []).some((r) => String(r.at || '').slice(0, 10) === today);
      if (alreadyToday) continue;

      let user = debt.crmUserId ? await UserModel.findById(debt.crmUserId) : null;
      if (!user && debt.telefono) {
        try {
          user = await UserModel.findByPhone(debt.telefono, debt.canal || 'whatsapp');
        } catch {
          /* ignore */
        }
      }
      if (!user) continue;

      const falta = Number(debt.falta) || Number(debt.montoCuota) || 0;
      const cuotaInfo =
        debt.numCuotas > 0
          ? ` (cuota ${Number(debt.cuotasPagadas || 0) + 1}/${debt.numCuotas})`
          : debt.tipo === 'servicio'
            ? ' (mensualidad de servicio)'
            : '';
      const text =
        `⏰ Recordatorio de cobro${cuotaInfo}\n` +
        `Hola ${debt.nombre || 'cliente'}, tienes un pago pendiente de S/ ${falta.toFixed(2)}.\n` +
        `Fecha acordada: ${due}.\n` +
        `Si ya pagaste, ignora este mensaje; si no, te esperamos antes de esa fecha.`;

      const sent = await sendReminderToUser(user, text);
      if (sent) {
        stats.sent++;
        const rec = Array.isArray(debt.recordatorios) ? debt.recordatorios.slice() : [];
        rec.push({ at: new Date().toISOString(), due, channel: String(user.channel || '') });
        debt.recordatorios = rec;
        debt.reminderStartedAt = debt.reminderStartedAt || today;
        debt.updatedAt = new Date().toISOString();
        await patchDebtDoc(ids.projectId, ids.apiKey, ids.erpId, debt.id, debt);
      }
    }
  }
  return stats;
}

/** Entrada unificada para eventos PIX */
export async function handlePixDebtEvent(ev: PixDebtEvent) {
  if (ev.event === 'sale') return ingestPixSale(ev);
  if (ev.event === 'payment' || ev.event === 'no_payment') return ingestPixPayment(ev);
  if (ev.event === 'stop_service') return ingestStopService(ev);
  return { ok: false, reason: 'event desconocido' };
}

/** Alta automática tras pedido de catálogo (venta PIX → deuda pendiente) */
export async function openDebtFromCatalogOrder(params: {
  companyId?: string | null;
  user: any;
  order: { total: number; storeName?: string };
  orderId?: string;
}): Promise<void> {
  const companyId = String(params.companyId || params.user?.company_id || '').trim();
  if (!companyId || !(Number(params.order?.total) > 0)) return;
  const name = String(params.user?.name || '').trim();
  const parts = name.split(/\s+/);
  await ingestPixSale({
    event: 'sale',
    companyId,
    crmCompanyId: companyId,
    userId: params.user?.id,
    phone: params.user?.phone,
    channel: params.user?.channel || 'whatsapp',
    chatAccountId: params.user?.phone,
    nombre: parts[0] || name || 'Cliente',
    apellidos: parts.slice(1).join(' '),
    total: Number(params.order.total),
    tipoOperacion: 'venta',
    plan: 'unico',
    pagoTipo: 'parcial',
    orderId: params.orderId || `cat_${params.user?.id}_${Date.now()}`,
    nota: params.order.storeName ? `Pedido catálogo ${params.order.storeName}` : 'Pedido catálogo PIX',
  });
}
