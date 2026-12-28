'use client';

import { useState } from 'react';
import { request } from '@/lib/client';
import type { Order } from '@/lib/types';
import { Field, FormError } from './field';
import { OrderView } from './order-view';
import { WhatsAppButton } from './whatsapp-button';

export function TrackForm() {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    setOrder(null);
    try { setOrder(await request<Order>('/orders/track', { method: 'POST', body })); } catch (cause) { setError((cause as Error).message); }
    setBusy(false);
  }

  return (
    <>
      <form onSubmit={submit}>
        <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
          <Field label="Numéro de commande" name="number" placeholder="DK-XXXXXXXX" autoComplete="off" required maxLength={30} />
          <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" placeholder="77 123 45 67" required maxLength={25} />
          <button type="submit" disabled={busy} className="btn-green">{busy ? 'Recherche…' : 'Suivre'}</button>
        </div>
        <FormError message={error} />
      </form>
      <div aria-live="polite" className="mt-10">{order && <><OrderView order={order} /><div className="mt-5"><WhatsAppButton text={`Bonjour, je vous écris à propos de ma commande ${order.number}.`} label="Écrire sur WhatsApp" /></div></>}</div>
    </>
  );
}
