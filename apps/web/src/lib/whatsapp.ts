import { money, PAYMENT } from './format';
import { site } from './site';
import type { Order } from './types';

/** Lien vers votre WhatsApp Business avec un message déjà rédigé, ou null si le numéro n'est pas renseigné. */
export const whatsappLink = (text: string) => (site.whatsapp ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}` : null);

export function orderMessage(order: Order) {
  return [
    `Bonjour ${site.name}, je viens de passer la commande ${order.number}.`,
    '',
    ...order.items.map((item) => `- ${item.quantity} x ${item.name}`),
    '',
    `Total : ${money(order.total)}`,
    order.pickup ? 'Retrait sur place' : `Livraison : ${order.address} (${order.zoneName})`,
    `Paiement : ${PAYMENT[order.paymentMethod]}`,
    `Nom : ${order.customerName}`,
  ].join('\n');
}
