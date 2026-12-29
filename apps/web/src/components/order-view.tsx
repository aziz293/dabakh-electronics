import { FileText } from 'lucide-react';
import { date, money, STATUS, termsNote } from '@/lib/format';
import type { Order } from '@/lib/types';

export function OrderView({ order }: { order: Order }) {
  return (
    <article className="rounded-2xl border border-line p-5 sm:p-7">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-xl tracking-normal">{order.number}<span className="ml-3 rounded-full bg-mist px-3 py-1 font-sans text-sm font-medium">{STATUS[order.status]}</span></h2>
        <p className="text-muted">{date(order.createdAt)}</p>
      </header>
      <ul className="mt-5 space-y-2 border-t border-line pt-5">
        {order.items.map((item) => <li key={item.id} className="flex justify-between gap-4"><span>{item.quantity} × {item.name}<span className="text-muted">{termsNote(item)}</span></span><span className="shrink-0">{money(item.unitPrice * item.quantity)}</span></li>)}
      </ul>
      <p className="mt-4 flex items-baseline justify-between border-t border-line pt-4 font-display"><span>Total hors livraison</span><strong className="text-xl font-semibold">{money(order.total)}</strong></p>
      {order.status === 'sold' && <a href={`/api/receipts/${order.id}`} target="_blank" className="btn-line mt-5"><FileText className="size-5" aria-hidden />Mon reçu en PDF</a>}
    </article>
  );
}
