import { type SocialPublishPost, type InstagramPostStats } from './socialPublishService.js';
export declare const SOCIAL_COMMENT_RULES_KEY = "social_comment_auto_reply_rules";
export declare const SOCIAL_COMMENT_MASTER_KEY = "social_comment_auto_reply_master";
export declare const GLOBAL_POST_ID = "*";
export type CommentMatchType = 'keywords' | 'any';
export type CommentAutoReplyRule = {
    id: string;
    channel: 'instagram' | 'messenger';
    /** ID interno del post en Apli Chat (sp_...) o '*' para todas las publicaciones */
    postId: string;
    /** keywords = palabras/frases clave; any = cualquier comentario entrante */
    matchType?: CommentMatchType;
    /** Palabras o frases clave (coma o salto de línea). Ignorado si matchType = any */
    trigger: string;
    /** Mensaje fijo de respuesta (sin IA). Usa {{nombre}} para etiquetar al comentarista */
    replyMessage: string;
    /** Si true, antepone @nombre y etiqueta al usuario en Facebook/Instagram */
    mentionUser?: boolean;
    enabled: boolean;
    createdAt: string;
    updatedAt?: string;
};
export type EngagementPanelData = {
    post: SocialPublishPost;
    stats: InstagramPostStats;
    rules: CommentAutoReplyRule[];
};
export type AutoReplyPanelData = {
    channel: 'instagram' | 'messenger';
    rules: CommentAutoReplyRule[];
    publishedPostsCount: number;
    /** Interruptor general Play/Pausa para todas las respuestas del canal */
    masterEnabled: boolean;
    scanReplied?: number;
};
export declare function readCommentReplyRules(companyId: string, slotId: string): Promise<CommentAutoReplyRule[]>;
export declare function listRulesForPost(companyId: string, slotId: string, channel: 'instagram' | 'messenger', postId: string): Promise<CommentAutoReplyRule[]>;
export declare function listGlobalRulesForChannel(companyId: string, slotId: string, channel: 'instagram' | 'messenger'): Promise<CommentAutoReplyRule[]>;
export declare function getMasterAutoReplyEnabled(companyId: string, slotId: string, channel: 'instagram' | 'messenger'): Promise<boolean>;
export declare function setMasterAutoReplyEnabled(companyId: string, slotId: string, channel: 'instagram' | 'messenger', enabled: boolean): Promise<boolean>;
export declare function getAutoReplyPanel(companyId: string, slotId: string, channel: 'instagram' | 'messenger'): Promise<AutoReplyPanelData>;
export declare function createCommentReplyRule(companyId: string, slotId: string, input: {
    channel: 'instagram' | 'messenger';
    postId: string;
    trigger: string;
    replyMessage: string;
    matchType?: CommentMatchType;
    mentionUser?: boolean;
}): Promise<CommentAutoReplyRule>;
export declare function reorderGlobalCommentReplyRules(companyId: string, slotId: string, channel: 'instagram' | 'messenger', orderedRuleIds: string[]): Promise<CommentAutoReplyRule[]>;
export declare function updateCommentReplyRule(companyId: string, slotId: string, ruleId: string, patch: Partial<Pick<CommentAutoReplyRule, 'trigger' | 'replyMessage' | 'enabled' | 'matchType' | 'mentionUser'>>): Promise<CommentAutoReplyRule | null>;
export declare function deleteCommentReplyRule(companyId: string, slotId: string, ruleId: string): Promise<boolean>;
export declare function getEngagementPanel(companyId: string, slotId: string, channel: 'instagram' | 'messenger', postId: string): Promise<EngagementPanelData | null>;
/** Revisa comentarios recientes y responde los que aún no tienen respuesta (respaldo si el webhook no llegó). */
export declare function scanUnrepliedComments(companyId: string, slotId: string, channel: 'instagram' | 'messenger', postId?: string): Promise<number>;
export declare function findPublishedPostByMediaId(publishedMediaId: string, channel: 'instagram' | 'messenger'): Promise<{
    companyId: string;
    slotId: string;
    postId: string;
    post: SocialPublishPost;
} | null>;
export declare function processIncomingSocialComment(args: {
    channel: 'instagram' | 'messenger';
    companyId: string;
    slotId: string;
    publishedMediaId: string;
    commentId: string;
    commentText: string;
    commenterId?: string;
    commenterName?: string;
    pageId?: string;
}): Promise<void>;
/** Revisa comentarios pendientes en todas las empresas con reglas activas (cada ~45s en background). */
export declare function processAllSocialCommentAutoReplies(): Promise<void>;
//# sourceMappingURL=socialCommentReplyService.d.ts.map