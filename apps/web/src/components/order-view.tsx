import { date, fee, money, PAYMENT, statusLabel } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';

const STEPS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

export function OrderProgress({ status, pickup }: { status: OrderStatus; pickup: boolean }) {
  if (status === 'cancelled') return <p className="font-medium text-alert">Cette commande a été annulée.</p>;
  const reached = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((step, i) => (
        <li key={step} aria-current={i === reached ? 'step' : undefined}>
          <span className={`block h-2 rounded-full ${i < reached ? 'bg-green' : i === reached ? 'bg-sun' : 'bg-line'}`} />
          <span className={`mt-2 block text-sm ${i === reached ? 'font-semibold' : 'text-muted'}`}>{statusLabel(step, pickup)}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderView({ order }: { order: Order }) {
  return (
    <article className="rounded-2xl border border-line p-5 sm:p-7">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-xl tracking-normal">{order.number}</h2>
        <p className="text-muted">{date(order.createdAt)}</p>
      </header>
      <OrderProgress status={order.status} pickup={order.pickup} />
      <ul className="mt-7 space-y-2 border-t border-line pt-5">
        {order.items.map((item) => <li key={item.id} className="flex justify-between gap-4"><span>{item.quantity} × {item.name}</span><span className="shrink-0">{money(item.unitPrice * item.quantity)}</span></li>)}
        <li className="flex justify-between gap-4 text-muted"><span>{order.pickup ? order.zoneName : `Livraison, ${order.zoneName}`}</span><span className="shrink-0">{fee(order.deliveryFee)}</span></li>
      </ul>
      <p className="mt-4 flex items-baseline justify-between border-t border-line pt-4 font-display"><span>Total</span><strong className="text-xl font-semibold">{money(order.total)}</strong></p>
      {order.status !== 'cancelled' && <p className="mt-1 text-muted">{order.paidAt ? 'Paiement reçu' : `Paiement en attente (${PAYMENT[order.paymentMethod]})`}</p>}
    </article>
  );
}
