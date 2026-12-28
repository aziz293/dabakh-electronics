'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import { fee as feeText, money, PAYMENT } from '@/lib/format';
import type { Order, PaymentMethod, User, Zone } from '@/lib/types';
import { useCart, useCartDetails } from './cart';
import { CartChanges, CartError, EmptyCart } from './cart-view';
import { Field, FormError } from './field';

export const LAST_ORDER = 'dabakh.derniere-commande';
const choice = 'flex min-h-14 items-center gap-3 rounded-xl border border-line px-4 py-3 has-checked:border-green has-checked:bg-mist has-checked:ring-1 has-checked:ring-green has-focus-visible:outline-3 has-focus-visible:outline-sun';

export function Checkout({ user, zones }: { user: User | null; zones: Zone[] }) {
  const router = useRouter();
  const { replace } = useCart();
  const { items, subtotal, changes, loading, error: cartError, refresh } = useCartDetails();
  const [zoneId, setZoneId] = useState(zones[0]?.id);
  const [error, setError] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [method, setMethod] = useState<PaymentMethod>('wave');
  const zone = zones.find(({ id }) => id === zoneId);
  const methods: PaymentMethod[] = zone?.pickup ? ['wave', 'orange_money', 'on_site'] : ['wave', 'orange_money'];
  const payment = methods.includes(method) ? method : 'wave';

  if (cartError) return <CartError message={cartError} retry={refresh} />;
  if (loading || state === 'done') return <p className="py-16 text-muted" role="status">Chargement…</p>;
  if (!items.length) return <><CartChanges changes={changes} /><EmptyCart /></>;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setState('sending');
    try {
      const order = await request<Order>('/orders', {
        method: 'POST',
        body: { ...data, items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })) },
      });
      try { sessionStorage.setItem(LAST_ORDER, JSON.stringify(order)); } catch {}
      setState('done');
      replace([]);
      router.push(`/commande/merci?numero=${order.number}`);
    } catch (cause) {
      setError((cause as Error).message);
      setState('idle');
      refresh();
    }
  }

  return (
    <>
      <CartChanges changes={changes} />
      <form onSubmit={submit} className="grid items-start gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div className="space-y-10">
          <fieldset className="space-y-4">
            <legend className="mb-4 font-display text-2xl font-semibold tracking-tight">Vos coordonnées</legend>
            {!user && <p className="text-muted">Pas besoin de compte pour commander. Déjà client ? <Link href="/connexion?retour=/commande" className="link">Se connecter</Link></p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom complet" name="customerName" autoComplete="name" defaultValue={user?.name} required minLength={2} maxLength={80} />
              <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" defaultValue={user?.phone ?? ''} placeholder="77 123 45 67" hint="De préférence votre numéro WhatsApp : la suite se passe là-bas." required maxLength={25} />
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-4 font-display text-2xl font-semibold tracking-tight">Livraison ou retrait</legend>
            <div className="space-y-3">
              {zones.map(({ id, name, fee, delay }) => (
                <label key={id} className={choice}>
                  <input type="radio" name="zone" value={id} checked={zoneId === id} onChange={() => setZoneId(id)} className="size-5 shrink-0 accent-green" />
                  <span className="flex-1"><span className="block font-medium">{name}</span><span className="text-sm text-muted">{delay}</span></span>
                  <span className="font-display font-medium">{feeText(fee)}</span>
                </label>
              ))}
            </div>
            <div className="mt-5 space-y-4">
              {!zone?.pickup && <Field label="Adresse" name="address" autoComplete="street-address" placeholder="Quartier, rue, repère" required minLength={5} maxLength={250} />}
              <label className="block"><span className="mb-1.5 block font-medium">Précisions <span className="font-normal text-muted">(facultatif)</span></span><textarea name="note" rows={3} maxLength={500} className="field" /></label>
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-display text-2xl font-semibold tracking-tight">Paiement</legend>
            <p className="mb-4 text-muted">{zone?.pickup ? 'Payez d’avance, ou sur place en retirant votre commande.' : 'Le paiement se fait avant la livraison.'} Rien n’est débité ici : nous réglons les détails sur WhatsApp.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {methods.map((id) => (
                <label key={id} className={choice}><input type="radio" name="paymentMethod" value={id} checked={id === payment} onChange={() => setMethod(id)} className="size-5 shrink-0 accent-green" /><span className="font-medium">{PAYMENT[id]}</span></label>
              ))}
            </div>
          </fieldset>
        </div>
        <aside className="rounded-2xl bg-mist p-6 lg:sticky lg:top-6" aria-label="Récapitulatif">
          <h2 className="mb-4 text-xl">Récapitulatif</h2>
          <ul className="space-y-2.5">
            {items.map(({ product, quantity }) => <li key={product.id} className="flex justify-between gap-4"><span>{quantity} × {product.name}</span><span className="shrink-0 tabular-nums">{money(product.price * quantity)}</span></li>)}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-line pt-5">
            <div className="flex justify-between"><dt>Sous-total</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Livraison</dt><dd>{feeText(zone?.fee ?? 0)}</dd></div>
            <div className="flex items-baseline justify-between pt-2 font-display"><dt className="text-lg font-medium">Total</dt><dd className="text-2xl font-semibold tracking-tight" data-testid="total">{money(subtotal + (zone?.fee ?? 0))}</dd></div>
          </dl>
          <FormError message={error} />
          <button type="submit" disabled={state !== 'idle'} className="btn-sun mt-6 w-full">{state === 'sending' ? 'Envoi…' : 'Confirmer la commande'}</button>
        </aside>
      </form>
    </>
  );
}
