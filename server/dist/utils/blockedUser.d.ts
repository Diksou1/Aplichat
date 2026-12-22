/** Usuario bloqueado: ignorar todo mensaje entrante (no descargar, guardar ni notificar). */
export declare function isUserBlocked(user: {
    is_blocked?: boolean;
} | null | undefined): boolean;
/** @deprecated use isUserBlocked — mantiene firma para llamadas existentes */
export declare function shouldDropBlockedIncoming(_messageType: string | undefined | null, user: {
    is_blocked?: boolean;
} | null | undefined): boolean;
//# sourceMappingURL=blockedUser.d.ts.map