/**
 * Scopes OAuth de Meta pedidos desde Apli Chat.
 * Deben coincidir con permisos habilitados en developers.facebook.com → App Apli.
 */
/** Instagram: DMs + comentarios + publicar Reels + página FB vinculada. */
export const INSTAGRAM_OAUTH_SCOPES = [
    'pages_show_list',
    'pages_messaging',
    'pages_read_engagement',
    'pages_read_user_content',
    'pages_manage_posts',
    'pages_manage_engagement',
    'pages_manage_metadata',
    'instagram_basic',
    'instagram_manage_messages',
    'instagram_manage_comments',
    'instagram_content_publish',
    'instagram_manage_insights',
].join(',');
/** Messenger + publicar/comentarios en la Página de Facebook. */
export const MESSENGER_OAUTH_SCOPES = [
    'pages_show_list',
    'pages_messaging',
    'pages_read_engagement',
    'pages_read_user_content',
    'pages_manage_posts',
    'pages_manage_engagement',
    'pages_manage_metadata',
].join(',');
/** Configuración "Inicio de sesión con Facebook para empresas" (Ichat). */
export const DEFAULT_META_BUSINESS_LOGIN_CONFIG_ID = '2247622729101750';
/** Portafolio comercial Meta "APLI" (business_id en Business Suite). */
export const DEFAULT_META_BUSINESS_PORTFOLIO_ID = '1296438848751489';
export function getMetaBusinessLoginConfigId() {
    return String(process.env.META_BUSINESS_LOGIN_CONFIG_ID || DEFAULT_META_BUSINESS_LOGIN_CONFIG_ID).trim();
}
export function getMetaBusinessPortfolioId() {
    return String(process.env.META_BUSINESS_PORTFOLIO_ID || DEFAULT_META_BUSINESS_PORTFOLIO_ID).trim();
}
