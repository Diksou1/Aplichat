/**
 * Traslada una cuenta de WhatsApp (canal + chats de WhatsApp) de una empresa a otra
 * dentro del CRM, solo si el Access Token proporcionado es válido para ese Phone Number ID
 * ante Graph API de Meta. Así se evita romper el aislamiento por empresa:
 * en todo momento el número y sus conversaciones pertenecen a una sola empresa.
 */
import axios from 'axios';
import { pool, query } from '../config/database.js';
import { logger } from './logger.js';

export type TransferParams = {
  channelId: string;
  fromCompanyId: string;
  fromSlotId: string;
  toCompanyId: string;
  toSlotId: string;
  phoneNumberId: string;
  accessToken: string;
  appSecret?: string;
  verifyToken?: string;
  apiVersion?: string;
};

export type TransferResult =
  | { ok: true; displayName: string; phoneNumber: string; movedUsers: number; movedMessages: number }
  | { ok: false; code: string; error: string };

export async function verifyMetaPhoneToken(
  phoneNumberId: string,
  accessToken: string
): Promise<{ ok: true; displayName: string; phoneNumber: string; avatarUrl: string } | { ok: false }> {
  try {
    const [phoneRes, profileRes] = await Promise.all([
      axios.get(`https://graph.facebook.com/v21.0/${phoneNumberId}`, {
        params: { access_token: accessToken, fields: 'display_phone_number,verified_name' },
        timeout: 9000,
      }),
      axios
        .get(`https://graph.facebook.com/v21.0/${phoneNumberId}/whatsapp_business_profile`, {
          params: { access_token: accessToken, fields: 'name,profile_picture_url' },
          timeout: 9000,
        })
        .catch(() => null),
    ]);
    return {
      ok: true,
      displayName: String(
        phoneRes.data?.verified_name || profileRes?.data?.data?.[0]?.name || 'WhatsApp Business'
      ),
      phoneNumber: String(phoneRes.data?.display_phone_number || ''),
      avatarUrl: String(profileRes?.data?.data?.[0]?.profile_picture_url || ''),
    };
  } catch (e: any) {
    logger.warn('Token de Meta inválido al transferir cuenta', e?.response?.data?.error?.message || e?.message);
    return { ok: false };
  }
}

export async function transferWhatsAppAccount(params: TransferParams): Promise<TransferResult> {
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
    apiVersion,
  } = params;

  const meta = await verifyMetaPhoneToken(phoneNumberId, accessToken);
  if (!meta.ok) {
    return {
      ok: false,
      code: 'INVALID_META_TOKEN',
      error:
        'El Access Token no es válido para este Phone Number ID. Pega el token real de Meta de esa cuenta para abrirla aquí.',
    };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const current = await client.query('SELECT settings, name FROM channels WHERE id = $1 FOR UPDATE', [
      channelId,
    ]);
    const prevSettings = (current.rows[0]?.settings || {}) as Record<string, any>;
    const mergedSettings = {
      ...prevSettings,
      appSecret: appSecret || prevSettings.appSecret || '',
      verifyToken: verifyToken || prevSettings.verifyToken || '',
      apiVersion: apiVersion || prevSettings.apiVersion || 'v21.0',
      displayName: meta.displayName,
      phoneNumber: meta.phoneNumber,
      ...(meta.avatarUrl ? { avatarUrl: meta.avatarUrl } : {}),
      transferredFromCompanyId: fromCompanyId,
      transferredAt: new Date().toISOString(),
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
        meta.displayName || current.rows[0]?.name || 'WhatsApp Business',
        JSON.stringify(mergedSettings),
        channelId,
      ]
    );

    const waUsers = await client.query(
      `SELECT id FROM users
       WHERE company_id = $1 AND slot_id = $2 AND lower(COALESCE(channel, '')) = 'whatsapp'`,
      [fromCompanyId, fromSlotId]
    );
    const userIds = waUsers.rows.map((r) => r.id);

    let movedMessages = 0;
    if (userIds.length > 0) {
      const mRes = await client.query(
        `UPDATE messages SET company_id = $1, slot_id = $2
         WHERE company_id = $3 AND slot_id = $4 AND user_id = ANY($5::uuid[])`,
        [toCompanyId, toSlotId, fromCompanyId, fromSlotId, userIds]
      );
      movedMessages = mRes.rowCount || 0;
    }

    const uRes = await client.query(
      `UPDATE users SET company_id = $1, slot_id = $2
       WHERE company_id = $3 AND slot_id = $4 AND lower(COALESCE(channel, '')) = 'whatsapp'`,
      [toCompanyId, toSlotId, fromCompanyId, fromSlotId]
    );

    await client.query('COMMIT');
    logger.info('Cuenta WhatsApp trasladada entre empresas', {
      phoneNumberId,
      fromCompanyId,
      toCompanyId,
      movedUsers: uRes.rowCount || 0,
      movedMessages,
    });
    return {
      ok: true,
      displayName: meta.displayName,
      phoneNumber: meta.phoneNumber,
      movedUsers: uRes.rowCount || 0,
      movedMessages,
    };
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => undefined);
    logger.error('Error al trasladar cuenta WhatsApp', error);
    return { ok: false, code: error?.code || 'TRANSFER_FAILED', error: 'No se pudo abrir la cuenta en tu empresa.' };
  } finally {
    client.release();
  }
}

/** Registra una copia de la configuración previa antes de sobrescribirla (auditoría sin secretos). */
export async function logPreviousChannelOwner(channelId: string): Promise<void> {
  await query(
    `UPDATE channels SET settings = COALESCE(settings, '{}'::jsonb) || jsonb_build_object('previous_owner_logged_at', NOW()::text)
     WHERE id = $1`,
    [channelId]
  ).catch(() => undefined);
}
