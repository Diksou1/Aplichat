import axios from 'axios';

const DEFAULT_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
const DEFAULT_PROJECT = process.env.FIREBASE_PROJECT_ID || 'cubic-9dfb1';

function readField(fields: any, key: string): string {
  const v = fields?.[key];
  if (!v || typeof v !== 'object') return '';
  if ('stringValue' in v) return String(v.stringValue || '').trim();
  if ('integerValue' in v) return String(v.integerValue);
  if ('booleanValue' in v) return String(v.booleanValue);
  return '';
}

function readMap(fields: any, key: string): Record<string, any> | null {
  const v = fields?.[key]?.mapValue?.fields;
  return v && typeof v === 'object' ? v : null;
}

function mapFirestoreDoc(data: any): Record<string, any> {
  const fields = data?.fields;
  if (!fields) return {};
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    const val = v as any;
    if (val?.stringValue !== undefined) out[k] = val.stringValue;
    else if (val?.integerValue !== undefined) out[k] = parseInt(val.integerValue, 10);
    else if (val?.booleanValue !== undefined) out[k] = val.booleanValue;
    else if (val?.mapValue?.fields) {
      out[k] = {};
      for (const [sk, sv] of Object.entries(val.mapValue.fields)) {
        const sval = sv as any;
        if (sval?.stringValue !== undefined) out[k][sk] = sval.stringValue;
        else if (sval?.mapValue?.fields) {
          out[k][sk] = mapFirestoreDoc({ fields: sval.mapValue.fields });
        }
      }
    }
  }
  return out;
}

async function fetchDoc(collection: string, docId: string): Promise<Record<string, any> | null> {
  const base = `https://firestore.googleapis.com/v1/projects/${DEFAULT_PROJECT}/databases/(default)/documents`;
  try {
    const res = await axios.get(`${base}/${collection}/${encodeURIComponent(docId)}?key=${DEFAULT_API_KEY}`, {
      timeout: 8000,
    });
    return mapFirestoreDoc(res.data);
  } catch {
    return null;
  }
}

async function fetchCompanyInfo(companyId: string): Promise<Record<string, any> | null> {
  const base = `https://firestore.googleapis.com/v1/projects/${DEFAULT_PROJECT}/databases/(default)/documents`;
  try {
    const res = await axios.get(
      `${base}/companies/${encodeURIComponent(companyId)}/info/main?key=${DEFAULT_API_KEY}`,
      { timeout: 8000 }
    );
    return mapFirestoreDoc(res.data);
  } catch {
    return null;
  }
}

export interface StoreQuestProfile {
  storeName: string;
  dedication: string;
  description: string;
  salesChannel: string;
  hoursLabel: string;
  is24x7: boolean;
  phone: string;
  address: string;
}

/** Resuelve empresa padre si el ID es una tienda (IDST). */
async function resolveParentCompanyId(storeOrCompanyId: string): Promise<{ parentId: string; storeName: string }> {
  const id = String(storeOrCompanyId || '').trim();
  if (!id) return { parentId: '', storeName: '' };

  const tienda = await fetchDoc('tiendas', id);
  if (tienda?.companyId) {
    return { parentId: String(tienda.companyId), storeName: String(tienda.nombre || '') };
  }

  const almacen = await fetchDoc('almacenes', id);
  if (almacen?.companyId) {
    return { parentId: String(almacen.companyId), storeName: String(almacen.nombre || '') };
  }

  return { parentId: id, storeName: '' };
}

export async function loadStoreQuestProfile(erpCompanyId: string): Promise<StoreQuestProfile | null> {
  const { parentId, storeName: nameFromStore } = await resolveParentCompanyId(erpCompanyId);
  if (!parentId) return null;

  const [info, tiendaDoc] = await Promise.all([
    fetchCompanyInfo(parentId),
    fetchDoc('tiendas', erpCompanyId),
  ]);

  const aiBrief = String(info?.ai_company_brief || info?.ai_business_context?.summary || '').trim();
  const quest = info?.ai_quest?.answers || {};
  const dedicacion =
    String(quest?.q1_dedicacion?.label || info?.ai_business_context?.dedicacion || info?.businessType || '').trim();
  const hoursLabel = String(quest?.hours?.label || '').trim();
  const hoursId = String(quest?.hours?.id || '').toLowerCase();
  const canal = String(quest?.canal?.label || '').trim();
  const pix = tiendaDoc?.pix_profile || {};
  const storeName =
    String(tiendaDoc?.nombre || nameFromStore || info?.firstStoreName || info?.nombre || 'nuestra tienda').trim();
  const description =
    String(
      pix?.informacion_tienda ||
        tiendaDoc?.informacion_tienda ||
        tiendaDoc?.descripcion ||
        info?.ai_business_context?.customDescription ||
        aiBrief ||
        dedicacion
    ).trim();

  const is24x7 =
    hoursId.includes('24') ||
    /24\s*\/\s*7|24\s*horas|todo el dia|todo el día/i.test(hoursLabel) ||
    /24\s*\/\s*7|24\s*horas/i.test(aiBrief);

  let hoursText = hoursLabel;
  if (!hoursText && aiBrief.includes('Horarios:')) {
    hoursText = aiBrief.split('Horarios:').pop()?.trim() || '';
  }

  return {
    storeName,
    dedication: dedicacion || 'comercio y atención al cliente',
    description,
    salesChannel: canal,
    hoursLabel: hoursText,
    is24x7,
    phone: String(pix?.telefono || tiendaDoc?.telefono || '').trim(),
    address: String(pix?.direccion || tiendaDoc?.direccion || '').trim(),
  };
}

export function buildBusinessIntroReply(profile: StoreQuestProfile): string {
  const parts: string[] = [];

  parts.push(
    `Somos *${profile.storeName}* y nos dedicamos a *${profile.dedication}*.`
  );

  const genericDesc = /tienda principal creada|registrar la empresa/i;
  if (
    profile.description &&
    profile.description !== profile.dedication &&
    !genericDesc.test(profile.description)
  ) {
    parts.push(profile.description);
  }

  if (profile.salesChannel) {
    parts.push(`Atendemos por *${profile.salesChannel.toLowerCase()}*.`);
  }

  if (profile.is24x7) {
    parts.push('Nuestro horario de atención es *24 horas, los 7 días de la semana*.');
  } else if (profile.hoursLabel) {
    parts.push(`Nuestro horario de atención es: *${profile.hoursLabel}*.`);
  } else {
    parts.push('Consulta nuestro horario de atención con un asesor.');
  }

  if (profile.address) {
    parts.push(`📍 ${profile.address}`);
  }

  parts.push('¿En qué más puedo ayudarte? Pregúntame por productos, precios o disponibilidad.');

  return parts.join('\n\n');
}
