import { Request, Response } from 'express';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';

const SETTINGS_KEY = 'gmail_message_templates';

export type GmailTemplatePurpose = 'cobro' | 'campana' | 'general';

export interface GmailMessageTemplate {
  id: string;
  name: string;
  purpose: GmailTemplatePurpose;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  designId?: string;
  updatedAt: number;
  createdAt: number;
}

function companyAndSlot(req: Request): { companyId?: string; slotId: string } {
  const companyId = (req as any).user?.company_id as string | undefined;
  const slotId = String((req as any).slotId || req.headers['x-slot-id'] || 'slot-1');
  return { companyId, slotId };
}

async function readTemplates(companyId: string | undefined, slotId: string): Promise<GmailMessageTemplate[]> {
  if (!companyId) return [];
  const raw = await SettingsModel.get(SETTINGS_KEY, companyId, slotId);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeTemplates(
  companyId: string,
  slotId: string,
  templates: GmailMessageTemplate[]
): Promise<void> {
  await SettingsModel.set(
    SETTINGS_KEY,
    JSON.stringify(templates),
    'Plantillas de mensajes Gmail (cobros/campañas)',
    companyId,
    slotId
  );
}

function sanitizeTemplate(input: any, existing?: GmailMessageTemplate): GmailMessageTemplate | null {
  const name = String(input?.name || '').trim().slice(0, 120);
  const subject = String(input?.subject || '').trim().slice(0, 250);
  const bodyHtml = String(input?.bodyHtml || '').trim();
  if (!name || !subject || !bodyHtml) return null;
  const purposeRaw = String(input?.purpose || 'cobro');
  const purpose: GmailTemplatePurpose =
    purposeRaw === 'campana' || purposeRaw === 'general' ? purposeRaw : 'cobro';
  const now = Date.now();
  return {
    id: String(existing?.id || input?.id || `tpl_${now}_${Math.random().toString(36).slice(2, 8)}`),
    name,
    purpose,
    subject,
    bodyHtml: bodyHtml.slice(0, 100_000),
    bodyText: String(input?.bodyText || '')
      .trim()
      .slice(0, 20_000) || undefined,
    designId: String(input?.designId || existing?.designId || '').trim().slice(0, 64) || undefined,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export const listGmailTemplates = async (req: Request, res: Response): Promise<void> => {
  try {
    const { companyId, slotId } = companyAndSlot(req);
    if (!companyId) {
      res.status(401).json({ error: 'Sin empresa' });
      return;
    }
    const templates = await readTemplates(companyId, slotId);
    templates.sort((a, b) => b.updatedAt - a.updatedAt);
    res.json({ templates });
  } catch (error) {
    logger.error('listGmailTemplates', error);
    res.status(500).json({ error: 'No se pudieron cargar las plantillas' });
  }
};

export const upsertGmailTemplate = async (req: Request, res: Response): Promise<void> => {
  try {
    const { companyId, slotId } = companyAndSlot(req);
    if (!companyId) {
      res.status(401).json({ error: 'Sin empresa' });
      return;
    }
    const list = await readTemplates(companyId, slotId);
    const id = String(req.body?.id || '').trim();
    const existing = id ? list.find((t) => t.id === id) : undefined;
    const next = sanitizeTemplate(req.body, existing);
    if (!next) {
      res.status(400).json({ error: 'Nombre, asunto y cuerpo HTML son obligatorios' });
      return;
    }
    const others = list.filter((t) => t.id !== next.id);
    others.push(next);
    await writeTemplates(companyId, slotId, others);
    res.json({ success: true, template: next });
  } catch (error) {
    logger.error('upsertGmailTemplate', error);
    res.status(500).json({ error: 'No se pudo guardar la plantilla' });
  }
};

export const deleteGmailTemplate = async (req: Request, res: Response): Promise<void> => {
  try {
    const { companyId, slotId } = companyAndSlot(req);
    if (!companyId) {
      res.status(401).json({ error: 'Sin empresa' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'id requerido' });
      return;
    }
    const list = await readTemplates(companyId, slotId);
    const next = list.filter((t) => t.id !== id);
    await writeTemplates(companyId, slotId, next);
    res.json({ success: true });
  } catch (error) {
    logger.error('deleteGmailTemplate', error);
    res.status(500).json({ error: 'No se pudo eliminar la plantilla' });
  }
};
