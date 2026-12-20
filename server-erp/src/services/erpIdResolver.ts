import pg from 'pg';
import type { StoreQuestProfile } from './storeQuestService.js';

let pool: pg.Pool | null = null;

function getPool(): pg.Pool | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!pool) {
    pool = new pg.Pool({
      connectionString: url,
      ssl: url.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
    });
  }
  return pool;
}

export interface ResolvedStoreLink {
  erpCompanyId: string;
  crmCompanyId: string;
  storeName: string;
  slotId: string;
}

/** ID de tienda desde payload, Neon (companies + settings) o usuario CRM. */
export async function resolveStoreLink(input: {
  erpCompanyId?: string;
  iconosCompanyId?: string;
  crmCompanyId?: string;
  userId?: string;
  slotId?: string;
}): Promise<ResolvedStoreLink | null> {
  const slotId = input.slotId?.trim() || 'slot-1';
  const fromPayload = (input.erpCompanyId || input.iconosCompanyId || '').trim();
  if (fromPayload) {
    return {
      erpCompanyId: fromPayload,
      crmCompanyId: input.crmCompanyId?.trim() || '',
      storeName: '',
      slotId,
    };
  }

  const db = getPool();
  if (!db) return null;

  const userId = input.userId?.trim();
  const crmCompanyId = input.crmCompanyId?.trim();

  try {
    if (userId) {
      const res = await db.query(
        `SELECT u.company_id::text AS company_id,
                c.iconos_company_id,
                c.iconos_company_name,
                s.value AS settings_erp_id
         FROM users u
         LEFT JOIN companies c ON c.id = u.company_id
         LEFT JOIN settings s
           ON s.company_id = u.company_id
          AND s.slot_id = $2
          AND s.key = 'erp_company_id'
         WHERE u.id = $1
         LIMIT 1`,
        [userId, slotId]
      );
      const row = res.rows[0];
      if (row) {
        const erpId = String(row.settings_erp_id || row.iconos_company_id || '').trim();
        if (erpId) {
          return {
            erpCompanyId: erpId,
            crmCompanyId: String(row.company_id || '').trim(),
            storeName: String(row.iconos_company_name || '').trim(),
            slotId,
          };
        }
      }
    }

    if (crmCompanyId) {
      const res = await db.query(
        `SELECT c.id::text AS company_id,
                c.iconos_company_id,
                c.iconos_company_name,
                s.value AS settings_erp_id
         FROM companies c
         LEFT JOIN settings s
           ON s.company_id = c.id
          AND s.slot_id = $2
          AND s.key = 'erp_company_id'
         WHERE c.id = $1
         LIMIT 1`,
        [crmCompanyId, slotId]
      );
      const row = res.rows[0];
      if (row) {
        const erpId = String(row.settings_erp_id || row.iconos_company_id || '').trim();
        if (erpId) {
          return {
            erpCompanyId: erpId,
            crmCompanyId: String(row.company_id || crmCompanyId).trim(),
            storeName: String(row.iconos_company_name || '').trim(),
            slotId,
          };
        }
      }
    }
  } catch (err) {
    console.error('[erpIdResolver]', (err as Error)?.message || err);
  }

  return null;
}

/** Perfil mínimo si Firestore falla pero la tienda está vinculada en Neon. */
export function minimalProfileFromLink(link: ResolvedStoreLink): StoreQuestProfile {
  return {
    storeName: link.storeName || 'nuestra tienda',
    dedication: 'atención y ventas',
    description: '',
    salesChannel: '',
    hoursLabel: '',
    is24x7: false,
    phone: '',
    address: '',
  };
}
