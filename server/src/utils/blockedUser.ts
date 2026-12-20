/** Usuario bloqueado: ignorar todo mensaje entrante (no descargar, guardar ni notificar). */
export function isUserBlocked(user: { is_blocked?: boolean } | null | undefined): boolean {
  return !!user?.is_blocked;
}

/** @deprecated use isUserBlocked — mantiene firma para llamadas existentes */
export function shouldDropBlockedIncoming(
  _messageType: string | undefined | null,
  user: { is_blocked?: boolean } | null | undefined
): boolean {
  return isUserBlocked(user);
}
