'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import { date, money, STATUS } from '@/lib/format';
import { site } from '@/lib/site';
import type { Order, OrderStatus } from '@/lib/types';
import { FormError } from '../field';

export function OrderTable({ orders, empty }: { orders: Order[]; empty: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function close(order: Order, status: OrderStatus) {
    if (status === 'cancelled' && !window.confirm(`Annuler la commande ${order.number} ? Les articles seront remis en stock.`)) return;
    setBusy(order.id);
    setError('');
    try { await request(`/admin/orders/${order.id}`, { method: 'PATCH', body: { status } }); } catch (cause) { setError((cause as Error).message); }
    router.refresh();
    setBusy('');
  }

  const chat = (order: Order) =>
    `https://wa.me/${order.phone.slice(1)}?text=${encodeURIComponent(`Bonjour ${order.customerName}, ici ${site.name} à propos de votre commande ${order.number} (${money(order.total)} hors livraison).`)}`;

  const receipt = (order: Order) =>
    `https://wa.me/${order.phone.slice(1)}?text=${encodeURIComponent(`Bonjour ${order.customerName}, merci pour votre achat chez ${site.name}. Voici votre reçu ${order.number} : ${site.url}/api/receipts/${order.id}`)}`;

  return (
    <>
      <FormError message={error} />
      {!orders.length && <p className="rounded-2xl bg-mist px-6 py-10 text-center text-muted">{empty}</p>}
      <ul className="space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="rounded-2xl border border-line p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 className="text-lg tracking-normal">{order.number}<span className="ml-3 rounded-full bg-mist px-3 py-1 font-sans text-sm font-medium">{STATUS[order.status]}</span></h3>
              <p className="font-display text-lg font-semibold">{money(order.total)}</p>
            </div>
            <div className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
              <div>
                <p className="font-medium">{order.customerName}, {order.phone}</p>
                {order.note && <p className="break-words whitespace-pre-line">{order.note}</p>}
                <p className="text-muted">{date(order.createdAt)}</p>
              </div>
              <ul>{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name}</li>)}</ul>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={chat(order)} target="_blank" rel="noopener noreferrer" className="btn-line min-h-11! px-5!">Écrire sur WhatsApp</a>
              {order.status === 'sold' && (
                <>
                  <a href={`/api/receipts/${order.id}`} target="_blank" className="btn-line min-h-11! px-5!">Reçu PDF</a>
                  <a href={receipt(order)} target="_blank" rel="noopener noreferrer" className="btn-green min-h-11! px-5!">Envoyer le reçu</a>
                </>
              )}
              {order.status === 'pending' && (
                <>
                  <button type="button" disabled={busy === order.id} onClick={() => close(order, 'sold')} className="btn-green min-h-11! px-5!">Marquer vendue</button>
                  <button type="button" disabled={busy === order.id} onClick={() => close(order, 'cancelled')} className="btn-line min-h-11! px-5! hover:border-alert! hover:text-alert!">Annuler</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
