import type { OrderStatus, PaymentMethod } from './types';

/** 595000 → « 595 000 F CFA » (espaces insécables). */
export const money = (amount: number) => `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0F\u00a0CFA`;

export const discount = (price: number, oldPrice: number) => Math.round((1 - price / oldPrice) * 100);

export const date = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Dakar' }).format(new Date(iso));

export const STATUS: Record<OrderStatus, string> = {
  pending: 'Reçue', confirmed: 'Confirmée', shipped: 'En livraison', delivered: 'Livrée', cancelled: 'Annulée',
};

export const PAYMENT: Record<PaymentMethod, string> = { cash: 'Espèces', wave: 'Wave', orange_money: 'Orange Money' };
