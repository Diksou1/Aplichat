/** Usuario bloqueado: ignorar todo mensaje entrante (no descargar, guardar ni notificar). */
export function isUserBlocked(user) {
    return !!user?.is_blocked;
}
/** @deprecated use isUserBlocked — mantiene firma para llamadas existentes */
export function shouldDropBlockedIncoming(_messageType, user) {
    return isUserBlocked(user);
}
//# sourceMappingURL=blockedUser.js.map