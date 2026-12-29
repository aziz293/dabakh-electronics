'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import { date, money, STATUS, termsNote } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';
import { chatLink, receiptLink } from '@/lib/whatsapp';
import { FormError } from '../field';

export function OrderTable({ orders, empty }: { orders: Order[]; empty: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function close(order: Order, status: OrderStatus) {
    if (status === 'cancelled' && !window.confirm(order.inStore ? `Annuler la vente ${order.number} ? Son reçu ne sera plus valable et les articles retirés du stock y reviendront.` : `Annuler la commande ${order.number} ? Les articles seront remis en stock.`)) return;
    setBusy(order.id);
    setError('');
    try { await request(`/admin/orders/${order.id}`, { method: 'PATCH', body: { status } }); } catch (cause) { setError((cause as Error).message); }
    router.refresh();
    setBusy('');
  }

  return (
    <>
      <FormError message={error} />
      {!orders.length && <p className="rounded-2xl bg-mist px-6 py-10 text-center text-muted">{empty}</p>}
      <ul className="space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="rounded-2xl border border-line p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 className="text-lg tracking-normal">{order.number}<span className="ml-3 rounded-full bg-mist px-3 py-1 font-sans text-sm font-medium">{STATUS[order.status]}{order.inStore && ', hors site'}</span></h3>
              <p className="font-display text-lg font-semibold">{money(order.total)}</p>
            </div>
            <div className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
              <div>
                <p className="font-medium">{[order.customerName, order.phone].filter(Boolean).join(', ')}</p>
                {order.note && <p className="break-words whitespace-pre-line">{order.note}</p>}
                <p className="text-muted">{order.soldAt ? `Vendue le ${date(order.soldAt)}` : date(order.createdAt)}</p>
              </div>
              <ul>{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name}<span className="text-muted">{termsNote(item)}</span></li>)}</ul>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {order.phone && <a href={chatLink(order)} target="_blank" rel="noopener noreferrer" className="btn-line min-h-11! px-5!">Écrire sur WhatsApp</a>}
              {order.status === 'sold' && (
                <>
                  <a href={`/api/receipts/${order.id}`} target="_blank" className="btn-line min-h-11! px-5!">Reçu PDF</a>
                  {order.phone && <a href={receiptLink(order)} target="_blank" rel="noopener noreferrer" className="btn-green min-h-11! px-5!">Envoyer le reçu</a>}
                  {order.inStore && <button type="button" disabled={busy === order.id} onClick={() => close(order, 'cancelled')} className="btn-line min-h-11! px-5! hover:border-alert! hover:text-alert!">Annuler la vente</button>}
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
