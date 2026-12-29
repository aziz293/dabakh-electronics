import { money, termsNote } from './format';
import { site } from './site';
import type { Order } from './types';

/** Lien vers votre WhatsApp Business avec un message déjà rédigé. */
export const whatsappLink = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

const customerLink = (order: Order, text: string) => `https://wa.me/${order.phone?.slice(1)}?text=${encodeURIComponent(`Bonjour ${order.customerName}, ${text}`)}`;

/** Messages de la boutique vers le client. À n'afficher que si la commande a un numéro. */
export const chatLink = (order: Order) => customerLink(order, `ici ${site.name} à propos de votre ${order.inStore ? 'achat' : 'commande'} ${order.number} (${money(order.total)}${order.inStore ? '' : ' hors livraison'}).`);
export const receiptLink = (order: Order) => customerLink(order, `merci pour votre achat chez ${site.name}. Voici votre reçu ${order.number} : ${site.url}/api/receipts/${order.id}`);

export function orderMessage(order: Order) {
  return [
    `Bonjour ${site.name}, je viens de passer la commande ${order.number}.`,
    '',
    ...order.items.map((item) => `- ${item.quantity} x ${item.name}${termsNote(item)} : ${money(item.unitPrice * item.quantity)}`),
    '',
    `Total hors livraison : ${money(order.total)}`,
    `Nom : ${order.customerName}`,
    ...(order.note ? [`Précisions : ${order.note}`] : []),
    '',
    'Je souhaite convenir du paiement et de la livraison.',
  ].join('\n');
}
