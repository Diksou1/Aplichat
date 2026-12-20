export type PublicOrderChannelId =
  | 'whatsapp'
  | 'telegram'
  | 'instagram'
  | 'messenger'
  | 'sms'
  | 'email';

export interface PublicOrderChannel {
  id: PublicOrderChannelId;
  name: string;
  icon: string;
  phone?: string;
  username?: string;
  pageId?: string;
  email?: string;
}

export interface CartOrderLine {
  name: string;
  qty: number;
  unitPrice: number;
  variantLabel?: string;
}

export interface CatalogCustomerInfo {
  name: string;
  phone?: string;
  email?: string;
}

export function buildOrderMessage(
  storeName: string,
  items: CartOrderLine[],
  customer?: CatalogCustomerInfo | null
): string {
  const lines = items.map(item => {
    const label = item.variantLabel ? `${item.name} (${item.variantLabel})` : item.name;
    const subtotal = item.unitPrice * item.qty;
    return `• ${label} x${item.qty} — S/ ${subtotal.toFixed(2)}`;
  });
  const total = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const header = storeName ? `Pedido — ${storeName}` : 'Pedido';
  const customerBlock = customer?.name
    ? `\n\nCliente: ${customer.name}${customer.phone ? `\nTel: ${customer.phone}` : ''}${
        customer.email ? `\nEmail: ${customer.email}` : ''
      }`
    : '';
  return `${header}\n\n${lines.join('\n')}\n\nTotal: S/ ${total.toFixed(2)}${customerBlock}`;
}

export function buildOrderChannelUrl(channel: PublicOrderChannel, message: string): string {
  const text = encodeURIComponent(message);
  switch (channel.id) {
    case 'whatsapp':
      if (channel.phone) return `https://wa.me/${channel.phone}?text=${text}`;
      return '';
    case 'telegram':
      if (channel.username) return `https://t.me/${channel.username}?text=${text}`;
      return `https://t.me/share/url?url=&text=${text}`;
    case 'sms':
      if (channel.phone) return `sms:+${channel.phone}?body=${text}`;
      return `sms:?body=${text}`;
    case 'email':
      if (channel.email) {
        const subject = encodeURIComponent('Pedido desde catálogo');
        return `mailto:${channel.email}?subject=${subject}&body=${text}`;
      }
      return `mailto:?body=${text}`;
    case 'messenger':
      if (channel.pageId) return `https://m.me/${channel.pageId}`;
      return 'https://www.messenger.com/';
    case 'instagram':
      if (channel.username) return `https://ig.me/m/${channel.username}`;
      return 'https://www.instagram.com/';
    default:
      return '#';
  }
}

export function channelNeedsClipboard(channel: PublicOrderChannel): boolean {
  return channel.id === 'instagram' || channel.id === 'messenger';
}
