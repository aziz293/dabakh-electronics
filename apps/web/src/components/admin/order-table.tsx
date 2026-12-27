'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import { date, money, PAYMENT, STATUS } from '@/lib/format';
import type { AdminOrder, OrderStatus } from '@/lib/types';
import { FormError } from '../field';

const ACTION: Record<OrderStatus, string> = { pending: '', confirmed: 'Confirmer', shipped: 'Mettre en livraison', delivered: 'Marquer livrée', cancelled: 'Annuler' };

export function OrderTable({ orders, empty }: { orders: AdminOrder[]; empty: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function move(order: AdminOrder, status: OrderStatus) {
    if (status === 'cancelled' && !window.confirm(`Annuler la commande ${order.number} ? Les articles seront remis en stock.`)) return;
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
              <h3 className="text-lg tracking-normal">{order.number}<span className="ml-3 rounded-full bg-mist px-3 py-1 font-sans text-sm font-medium">{STATUS[order.status]}</span></h3>
              <p className="font-display text-lg font-semibold">{money(order.total)}</p>
            </div>
            <div className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
              <div>
                <p className="font-medium">{order.customerName}, <a href={`tel:${order.phone}`} className="link">{order.phone}</a></p>
                <p className="break-words text-muted">{order.address} ({order.zoneName})</p>
                {order.note && <p className="mt-1 break-words">Note : {order.note}</p>}
                <p className="text-muted">{date(order.createdAt)}, {PAYMENT[order.paymentMethod]}</p>
              </div>
              <ul>{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name}</li>)}</ul>
            </div>
            {order.next.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {order.next.map((status) => <button key={status} type="button" disabled={busy === order.id} onClick={() => move(order, status)} className={`${status === 'cancelled' ? 'btn-line hover:border-alert! hover:text-alert!' : 'btn-green'} min-h-11! px-5!`}>{ACTION[status]}</button>)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
