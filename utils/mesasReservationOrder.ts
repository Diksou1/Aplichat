export interface PublicOrderChannel {
  id: string;
  label?: string;
  phone?: string;
  url?: string;
}

export function buildReservaMessage(
  brandName: string,
  data: {
    title: string;
    client: string;
    phone: string;
    date: string;
    time: string;
    duration: string;
    notes: string;
    mesaNumeros: string;
  }
): string {
  return [
    `Reserva en ${brandName}`,
    `Tipo: ${data.title}`,
    `Nombre: ${data.client}`,
    data.phone ? `Teléfono: ${data.phone}` : '',
    `Fecha: ${data.date}`,
    `Hora: ${data.time}`,
    `Duración: ${data.duration} min`,
    `Mesas: ${data.mesaNumeros}`,
    data.notes ? `Notas: ${data.notes}` : '',
    'Responde CONFIRMAR para completar tu reserva.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildOrderChannelUrl(channel: PublicOrderChannel, message: string): string | null {
  if (channel.url) {
    const join = channel.url.includes('?') ? '&' : '?';
    return `${channel.url}${join}text=${encodeURIComponent(message)}`;
  }
  const phone = String(channel.phone || '').replace(/\D/g, '');
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
