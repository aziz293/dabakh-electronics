import { money } from './format';
import { site } from './site';
import type { Order } from './types';

/** Lien vers votre WhatsApp Business avec un message déjà rédigé. */
export const whatsappLink = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

export function orderMessage(order: Order) {
  return [
    `Bonjour ${site.name}, je viens de passer la commande ${order.number}.`,
    '',
    ...order.items.map((item) => `- ${item.quantity} x ${item.name} : ${money(item.unitPrice * item.quantity)}`),
    '',
    `Total hors livraison : ${money(order.total)}`,
    `Nom : ${order.customerName}`,
    ...(order.note ? [`Précisions : ${order.note}`] : []),
    '',
    'Je souhaite convenir du paiement et de la livraison.',
  ].join('\n');
}
