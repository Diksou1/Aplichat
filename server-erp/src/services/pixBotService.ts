import axios from 'axios';
import { buildGreetingReply, isGreetingMessage } from '../utils/greetingIntent.js';
import { isCatalogIntentMessage, getPublicCatalogUrl } from '../utils/catalogIntent.js';
import { isOffTopicMessage, isStoreRelatedMessage } from '../utils/offTopicIntent.js';
import { buildBusinessIntroReply, loadStoreQuestProfile } from './storeQuestService.js';
import { minimalProfileFromLink, resolveStoreLink } from './erpIdResolver.js';
import type { StoreQuestProfile } from './storeQuestService.js';
import type { ResolvedStoreLink } from './erpIdResolver.js';
import { shouldProcessInboundMessage } from '../utils/messageDedupe.js';

const CRM_WEBHOOK_URL =
  process.env.CRM_WEBHOOK_URL ||
  'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api/webhooks/bot-crm';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function isHoursQuestion(text: string): boolean {
  const t = normalize(text);
  return /\b(horario|horarios|abren|cierran|atienden|a que hora|hasta que hora|24\s*\/\s*7|24 horas)\b/.test(t);
}

function isAboutBusinessQuestion(text: string): boolean {
  const t = normalize(text);
  return /\b(a que se dedican|a qué se dedican|de que trata|de qué trata|quienes son|quiénes son|que es esta tienda|qué es esta tienda)\b/.test(t);
}

async function sendToCrm(userId: string, response: string): Promise<void> {
  if (!userId || !response?.trim()) return;
  await axios.post(
    CRM_WEBHOOK_URL,
    { action: 'signal', userId, response: response.trim() },
    {
      timeout: 12000,
      headers: { 'Content-Type': 'application/json', 'X-CRM-Source': 'bot-crm' },
    }
  );
}

async function resolveProfile(input: {
  erpCompanyId?: string;
  iconosCompanyId?: string;
  crmCompanyId?: string;
  userId?: string;
  slotId?: string;
}): Promise<{ profile: StoreQuestProfile; link: ResolvedStoreLink } | null> {
  const link = await resolveStoreLink(input);
  if (!link) return null;

  const fromFirestore = await loadStoreQuestProfile(link.erpCompanyId);
  const profile = fromFirestore || minimalProfileFromLink(link);
  return { profile, link };
}

function buildCatalogReply(profile: StoreQuestProfile, crmCompanyId: string): string {
  const url = getPublicCatalogUrl(crmCompanyId);
  return (
    `¡Claro! Aquí tienes el catálogo de *${profile.storeName}*:\n\n` +
    `🔗 ${url}\n\n` +
    `Ábrelo, elige tus productos y cuando hagas el pedido te ayudo con el cobro.`
  );
}

export async function handleBotCrmWebhook(body: any): Promise<{ status: string; pipeline: string }> {
  const data = body?.data || body;
  const userId = String(data?.userId || body?.userId || '').trim();
  const text = String(data?.text || body?.query || '').trim();
  const messageId = String(data?.id || body?.id || '').trim();

  if (!userId) {
    return { status: 'ignored', pipeline: 'no_user' };
  }

  if (messageId && !shouldProcessInboundMessage(messageId)) {
    return { status: 'ignored', pipeline: 'duplicate' };
  }

  const resolved = await resolveProfile({
    erpCompanyId: data?.erp_company_id || body?.erp_company_id,
    iconosCompanyId: data?.iconos_company_id || body?.iconos_company_id,
    crmCompanyId: data?.company_id || body?.company_id,
    userId,
    slotId: data?.slot_id || body?.slot_id || 'slot-1',
  });

  if (!resolved) {
    console.warn('[PIX] Sin tienda vinculada para userId=', userId);
    await sendToCrm(userId, buildGreetingReply());
    return { status: 'fallback', pipeline: 'no_store_link' };
  }

  const { profile, link } = resolved;
  const crmCompanyId = link.crmCompanyId || String(data?.company_id || body?.company_id || '').trim();

  if (isGreetingMessage(text)) {
    await sendToCrm(userId, buildGreetingReply());
    return { status: 'ok', pipeline: 'greeting' };
  }

  if (isCatalogIntentMessage(text) && crmCompanyId) {
    await sendToCrm(userId, buildCatalogReply(profile, crmCompanyId));
    return { status: 'ok', pipeline: 'catalog_link' };
  }

  if (isAboutBusinessQuestion(text) || isHoursQuestion(text)) {
    await sendToCrm(userId, buildBusinessIntroReply(profile));
    return { status: 'ok', pipeline: 'business_info' };
  }

  if (isOffTopicMessage(text)) {
    await sendToCrm(userId, buildBusinessIntroReply(profile));
    return { status: 'ok', pipeline: 'off_topic_redirect' };
  }

  if (!isStoreRelatedMessage(text)) {
    await sendToCrm(userId, buildBusinessIntroReply(profile));
    return { status: 'ok', pipeline: 'general_redirect' };
  }

  // Pedido de catálogo sin companyId resuelto → aún así dar tip de catálogo + productos
  if (isCatalogIntentMessage(text)) {
    await sendToCrm(
      userId,
      `Puedo enviarte el *catálogo* de *${profile.storeName}*. Escribe *catálogo* de nuevo en un momento, o pídeme precio/stock/imagen de un producto.`
    );
    return { status: 'ok', pipeline: 'catalog_hint' };
  }

  await sendToCrm(
    userId,
    `Puedo ayudarte con *precios*, *stock* e *imágenes* de productos de *${profile.storeName}*, o enviarte el *catálogo* si lo pides.\n\nEscribe por ejemplo:\n• Catálogo\n• Precio de [producto]\n• Stock de [producto]\n• Imagen de [producto]`
  );
  return { status: 'ok', pipeline: 'product_hint' };
}
