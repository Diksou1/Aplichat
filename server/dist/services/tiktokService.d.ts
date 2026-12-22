export declare const TIKTOK_SETTINGS: {
    readonly accessToken: "tiktok_access_token";
    readonly refreshToken: "tiktok_refresh_token";
    readonly expiresAt: "tiktok_token_expires_at";
    readonly openId: "tiktok_open_id";
    readonly displayName: "tiktok_display_name";
    readonly avatarUrl: "tiktok_avatar_url";
    readonly updatedAt: "tiktok_updated_at";
    readonly clientKey: "tiktok_client_key";
    readonly clientSecret: "tiktok_client_secret";
    readonly businessId: "tiktok_business_id";
};
/** Scope mínimo Login Kit (docs oficiales). user.info.profile solo si está activo en la app TikTok. */
export declare const DEFAULT_TIKTOK_SCOPES = "user.info.basic";
export type TikTokCredentials = {
    clientKey: string;
    clientSecret: string;
};
export declare function getTikTokAppCredentials(companyId?: string, slotId?: string): Promise<TikTokCredentials | null>;
export declare function getTikTokRedirectUri(apiPublicUrl?: string): string;
export declare function getTikTokScopes(): string;
export declare function buildTikTokAuthorizeUrl(args: {
    clientKey: string;
    redirectUri: string;
    state: string;
    scopes?: string;
}): string;
export declare function exchangeTikTokCode(args: {
    clientKey: string;
    clientSecret: string;
    code: string;
    redirectUri: string;
}): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    openId: string;
    scope?: string;
}>;
export declare function refreshTikTokAccessToken(args: {
    clientKey: string;
    clientSecret: string;
    refreshToken: string;
}): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    openId?: string;
}>;
export declare function fetchTikTokUserInfo(accessToken: string): Promise<{
    openId?: string;
    displayName?: string;
    avatarUrl?: string;
}>;
export declare function persistTikTokTokens(companyId: string, slotId: string, tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
    openId: string;
    displayName?: string;
    avatarUrl?: string;
}): Promise<void>;
export declare function clearTikTokTokens(companyId: string, slotId: string): Promise<void>;
export declare function getTikTokConnection(companyId: string, slotId?: string): Promise<{
    connected: boolean;
    openId?: string;
    displayName?: string;
    avatarUrl?: string;
    expiresAt?: string;
    tokenExpired?: boolean;
    hasRefreshToken?: boolean;
}>;
/**
 * Renueva el access token si está por vencer y devuelve el estado de conexión actualizado.
 * TikTok no permite alargar expires_in; el refresh mantiene la sesión sin OAuth manual.
 */
export declare function getFreshTikTokConnection(companyId: string, slotId?: string): Promise<{
    connected: boolean;
    openId?: string;
    displayName?: string;
    avatarUrl?: string;
    expiresAt?: string;
    tokenExpired?: boolean;
    hasRefreshToken?: boolean;
    needsReconnect?: boolean;
    refreshError?: string;
}>;
export declare function ensureTikTokAccessToken(companyId: string, slotId?: string): Promise<{
    ok: true;
    accessToken: string;
    openId: string;
} | {
    ok: false;
    error: string;
}>;
/** Publica un video con Content Posting API (PULL_FROM_URL). */
export declare function publishTikTokVideo(args: {
    companyId: string;
    slotId: string;
    caption: string;
    mediaUrl: string;
}): Promise<{
    publishId: string;
}>;
/** Envía DM vía Business Messaging API (requiere producto aprobado + business_id). */
export declare function sendTikTokBusinessMessage(args: {
    companyId: string;
    slotId: string;
    conversationId: string;
    text: string;
}): Promise<string>;
/** Lista conversaciones TikTok Business Messaging (últimos 90 días). Requiere business_id. */
export declare function listTikTokConversations(args: {
    companyId: string;
    slotId: string;
    limit?: number;
}): Promise<{
    ok: true;
    conversations: Array<{
        id: string;
        participantName?: string;
        participantId?: string;
    }>;
} | {
    ok: false;
    error: string;
    needsBusinessMessaging: true;
}>;
//# sourceMappingURL=tiktokService.d.ts.map