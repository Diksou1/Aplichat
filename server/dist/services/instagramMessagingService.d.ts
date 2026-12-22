export declare function fetchInstagramContactProfile(senderId: string, pageToken: string): Promise<{
    name: string | null;
    avatarUrl: string | null;
    username: string | null;
} | null>;
export declare function enrichInstagramContactProfile(senderId: string, companyId: string, slotId?: string, pageToken?: string, hint?: {
    name?: string;
    username?: string;
}): Promise<void>;
/** Extrae la fecha real de expiración del mensaje de error de Meta Graph API. */
export declare function parseMetaTokenExpiryFromError(error?: string): string | undefined;
/** Corrige fecha de expiración obsoleta cuando el token sigue siendo válido ante Meta. */
export declare function reconcileInstagramExpiryMetadata(companyId: string, slotId?: string): Promise<string | undefined>;
export declare function validateInstagramAccessToken(userToken: string): Promise<{
    valid: boolean;
    error?: string;
}>;
/** Valida el token guardado e intenta refrescarlo; si falla, hay que reconectar OAuth. */
export declare function ensureInstagramTokenValid(companyId: string, slotId?: string): Promise<{
    ok: boolean;
    needsReconnect: boolean;
    error?: string;
}>;
export declare function invalidateMessengerMetaCaches(companyId: string, slotId?: string): void;
/** Valida/refresca token de usuario Messenger y fuerza nuevo page token si hace falta. */
export declare function ensureMessengerTokenValid(companyId: string, slotId?: string): Promise<{
    ok: boolean;
    needsReconnect: boolean;
    error?: string;
}>;
export declare function refreshMessengerPageAccessToken(companyId: string, slotId?: string): Promise<{
    pageToken: string;
    pageId: string;
} | null>;
export declare function invalidateInstagramMetaCaches(companyId: string, slotId?: string): void;
export declare function getMetaPageAccessToken(channel: 'instagram' | 'messenger', companyId: string, slotId?: string): Promise<{
    pageToken: string;
    pageId: string;
} | null>;
/** Registra webhooks de app Meta (instagram + page) hacia nuestro backend. */
export declare function ensureMetaMessagingWebhooks(): Promise<void>;
/**
 * Busca la Página de Facebook realmente vinculada a la cuenta IG Business guardada
 * y corrige page_id / page_token si quedó apuntando a otra página (p.ej. "Botica").
 */
export declare function repairInstagramPageBinding(companyId: string, slotId?: string): Promise<{
    repaired: boolean;
    pageId?: string;
    reason?: string;
}>;
export declare function ensureInstagramPageSubscribed(companyId: string, slotId?: string): Promise<void>;
export declare function ensureMessengerPageSubscribed(companyId: string, slotId?: string): Promise<void>;
/** Trae conversaciones de Instagram Graph API (fallback si webhooks no llegan). */
export declare function syncInstagramInbox(companyId: string, slotId?: string, force?: boolean, allowPageRepair?: boolean): Promise<{
    imported: number;
}>;
/**
 * Renueva el token OAuth de Instagram antes de que venza (~60 días más).
 * Solo funciona mientras el token sigue siendo válido; si ya expiró hay que reconectar OAuth.
 */
export declare function refreshInstagramTokenIfDue(companyId: string, slotId?: string): Promise<{
    refreshed: boolean;
    error?: string;
}>;
/** Renueva tokens de Instagram que están por vencer en todas las empresas. */
export declare function refreshAllInstagramTokensIfDue(): Promise<void>;
/**
 * Renueva el token OAuth de Messenger antes de que venza (~60 días).
 * También convierte tokens cortos (~2 h) a larga duración automáticamente.
 */
export declare function refreshMessengerTokenIfDue(companyId: string, slotId?: string): Promise<{
    refreshed: boolean;
    error?: string;
}>;
/** Renueva tokens de Messenger que están por vencer en todas las empresas. */
export declare function refreshAllMessengerTokensIfDue(): Promise<void>;
/** Sincroniza inbox de todas las empresas con Instagram conectado (no depende del CRM abierto). */
export declare function syncAllInstagramInboxes(): Promise<void>;
//# sourceMappingURL=instagramMessagingService.d.ts.map