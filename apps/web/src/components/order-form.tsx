'use client';

import { MessageCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import type { Order, Product, User } from '@/lib/types';
import type { ChoiceIds } from '@/lib/variants';
import { useCart } from './cart';
import { Field, FormError } from './field';

export const LAST_ORDER = 'dabakh.derniere-commande';

/** Enregistre la commande, puis passe à WhatsApp pour convenir du paiement et de la livraison. */
export function OrderForm({ user, items, onError }: { user: User | null; items: { product: Product; ids: ChoiceIds; quantity: number }[]; onError: () => void }) {
  const router = useRouter();
  const { replace } = useCart();
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setSending(true);
    try {
      const order = await request<Order>('/orders', { method: 'POST', body: { ...data, items: items.map(({ product, ids, quantity }) => ({ productId: product.id, ...ids, quantity })) } });
      try { sessionStorage.setItem(LAST_ORDER, JSON.stringify({ ...order, toSend: true })); } catch {}
      router.push(`/commande/merci?numero=${order.number}`);
      replace([]);
    } catch (cause) {
      setError((cause as Error).message);
      setSending(false);
      onError();
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 border-t border-line pt-6">
      <Field label="Nom complet" name="customerName" autoComplete="name" defaultValue={user?.name} required minLength={2} maxLength={80} />
      <Field label="Numéro WhatsApp" name="phone" type="tel" autoComplete="tel" defaultValue={user?.phone ?? ''} placeholder="77 123 45 67" required maxLength={25} />
      <label className="block"><span className="mb-1.5 block font-medium">Précisions <span className="font-normal text-muted">(facultatif)</span></span><textarea name="note" rows={2} maxLength={500} placeholder="Quartier de livraison, question…" className="field" /></label>
      <FormError message={error} />
      <button type="submit" disabled={sending} className="btn-sun w-full"><MessageCircle className="size-5" aria-hidden />{sending ? 'Envoi…' : 'Commander sur WhatsApp'}</button>
    </form>
  );
}
