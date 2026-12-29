import type { Condition, OrderStatus, Terms } from './types';

/** 595000 → « 595 000 F CFA » (espaces insécables). */
export const money = (amount: number) => `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0F\u00a0CFA`;

export const discount = (price: number, oldPrice: number) => Math.round((1 - price / oldPrice) * 100);

export const date = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Dakar' }).format(new Date(iso));

export const STATUS: Record<OrderStatus, string> = {
  pending: 'Nouvelle', sold: 'Vendue', cancelled: 'Annulée',
};


export const CONDITION: Record<Condition, string> = { new: 'Neuf', refurbished: 'Reconditionné', used: 'Occasion' };
export const warranty = (months: number) => (months ? `Garantie ${months} mois` : 'Sans garantie');

/** « neuf, garantie 12 mois », ou une chaîne vide si rien n'est précisé. */
export const terms = ({ condition, warrantyMonths }: Terms) =>
  [condition && CONDITION[condition], warrantyMonths !== null && warranty(warrantyMonths)].filter(Boolean).join(', ').toLowerCase();
/** Le même texte entre parenthèses, à placer après un nom d'article. */
export const termsNote = (item: Terms) => (terms(item) ? ` (${terms(item)})` : '');
