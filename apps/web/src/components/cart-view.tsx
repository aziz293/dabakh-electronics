'use client';

import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { money, terms } from '@/lib/format';
import type { User } from '@/lib/types';
import { productUrl } from '@/lib/variants';
import { Quantity } from './add-to-cart';
import { MAX_QUANTITY, useCart, useCartDetails } from './cart';
import { OrderForm } from './order-form';
import { ProductVisual } from './product-visual';

export function EmptyCart() {
  return (
    <div className="rounded-2xl bg-mist px-6 py-16 text-center">
      <h2 className="text-2xl">Votre panier est vide</h2>
      <p className="mt-2 text-muted">Les articles que vous ajoutez apparaîtront ici.</p>
      <Link href="/boutique" className="btn-green mt-6">Voir la boutique</Link>
    </div>
  );
}

export function CartError({ message, retry }: { message: string; retry: () => void }) {
  return <div role="alert" className="rounded-2xl bg-mist px-6 py-12 text-center"><p>{message}</p><button type="button" onClick={retry} className="btn-green mt-5">Réessayer</button></div>;
}

export function CartChanges({ changes }: { changes: string[] }) {
  if (!changes.length) return null;
  return <ul role="status" className="mb-6 space-y-1 rounded-2xl bg-sun-soft/40 px-5 py-4">{changes.map((change, i) => <li key={i}>{change}</li>)}</ul>;
}

export function CartView({ user }: { user: User | null }) {
  const { setQuantity } = useCart();
  const { items, subtotal, changes, loading, error, refresh } = useCartDetails();
  if (error) return <CartError message={error} retry={refresh} />;
  if (loading) return <p className="py-16 text-muted" role="status">Chargement du panier…</p>;
  if (!items.length) return <><CartChanges changes={changes} /><EmptyCart /></>;

  return (
    <>
      <CartChanges changes={changes} />
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <ul className="divide-y divide-line border-y border-line">
          {items.map(({ product, ids, quantity }) => (
            <li key={`${product.id} ${ids.colorId} ${ids.capacityId}`} className="grid grid-cols-[6rem_1fr] gap-4 py-5 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <ProductVisual product={product} sizes="150px" className="self-start rounded-xl" />
              <div className="flex min-w-0 flex-col justify-between gap-4">
                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                  <div><p className="text-sm text-muted">{[product.brand, terms(product)].filter(Boolean).join(', ')}</p><h2 className="text-lg font-medium"><Link href={productUrl(product, ids)} className="hover:text-green">{product.name}</Link></h2></div>
                  <p className="font-display text-lg font-semibold">{money(product.price * quantity)}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Quantity value={quantity} max={Math.min(product.stock, MAX_QUANTITY)} onChange={(value) => setQuantity({ id: product.id, ...ids }, value)} label={`Quantité, ${product.name}`} />
                  <button type="button" onClick={() => setQuantity({ id: product.id, ...ids }, 0)} aria-label={`Retirer ${product.name}`} className="inline-flex min-h-11 items-center gap-2 px-2 text-muted hover:text-alert"><Trash2 className="size-4.5" aria-hidden /><span className="max-sm:sr-only">Retirer</span></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="rounded-2xl bg-mist p-6" aria-label="Total">
          <div className="flex items-baseline justify-between"><span>Total</span><strong className="font-display text-2xl font-semibold tracking-tight">{money(subtotal)}</strong></div>
          <p className="mt-2 text-muted">Hors livraison. <Link href="/livraison" className="link">Voir les tarifs</Link></p>
          <OrderForm user={user} items={items} onError={refresh} />
          <Link href="/boutique" className="mt-2 flex min-h-11 items-center justify-center font-medium text-green hover:text-forest">Continuer mes achats</Link>
        </aside>
      </div>
    </>
  );
}
