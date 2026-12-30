'use client';

import { createContext, use, useState } from 'react';
import { discount, money } from '@/lib/format';
import type { Product } from '@/lib/types';
import { type Choice, type ChoiceIds, choiceIds, choiceAvailable, defaultChoice, findChoice, inChoice, productUrl } from '@/lib/variants';
import { AddToCart } from './add-to-cart';
import { Gallery } from './gallery';
import { Swatches } from './swatches';

const Context = createContext<{ product: Product; choice: Choice; choose: (change: ChoiceIds) => void } | null>(null);

function useChoice() {
  const context = use(Context);
  if (!context) throw new Error('À utiliser dans ProductChoice');
  return context;
}

/** Partage la capacité et la couleur choisies entre les photos, le prix et le bouton d'achat de la fiche. */
export function ProductChoice({ product, initial, children }: { product: Product; initial: ChoiceIds; children: React.ReactNode }) {
  const [ids, setIds] = useState(() => choiceIds(defaultChoice(product, findChoice(product, initial))));
  function choose(change: ChoiceIds) {
    const next = { ...ids, ...change };
    setIds(next);
    // L'adresse suit le choix : on peut partager ou actualiser la page.
    window.history.replaceState(null, '', productUrl(product, next));
  }
  return <Context value={{ product, choice: findChoice(product, ids), choose }}>{children}</Context>;
}

export function ChosenGallery() {
  const { product, choice } = useChoice();
  return <Gallery product={inChoice(product, choice)} />;
}

export function ChosenPrice() {
  const { product, choice } = useChoice();
  const { price, oldPrice } = inChoice(product, choice);
  return (
    <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-display" aria-live="polite">
      <p className="text-3xl font-semibold tracking-tight"><span key={price} className="rise inline-block">{money(price)}</span></p>
      {oldPrice && <><s className="text-lg text-muted">{money(oldPrice)}</s><span className="rounded-full bg-forest px-2.5 py-0.5 text-sun">−{discount(price, oldPrice)} %</span></>}
    </div>
  );
}

export function Purchase() {
  const { product, choice, choose } = useChoice();
  const { color, capacity } = choice;
  const { available, name } = inChoice(product, choice);
  return (
    <>
      {capacity && (
        <div role="group" aria-labelledby="capacite" className="mt-6">
          <p id="capacite" className="mb-2">Capacité</p>
          <div className="flex flex-wrap gap-2.5">
            {product.capacities.map((option) => ({ ...option, available: choiceAvailable(product, { capacity: option }) })).map((option) => (
              <button key={option.id} type="button" onClick={() => choose({ capacityId: option.id })} aria-pressed={option.id === capacity.id} className="min-h-14 rounded-xl border border-line px-4 py-2 text-left transition hover:border-green active:scale-97 aria-pressed:border-green aria-pressed:bg-mist aria-pressed:ring-1 aria-pressed:ring-green">
                <span className={`block font-medium ${option.available ? '' : 'text-muted line-through'}`}>{option.name}</span>
                <span className="block text-sm text-muted">{option.available ? money(option.price) : 'Indisponible'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {color && (
        <div className="mt-6">
          <p className="mb-1.5" aria-live="polite">Couleur : <strong className="font-medium">{color.name}</strong></p>
          {/* La disponibilité montrée est celle de la capacité choisie. */}
          <Swatches colors={product.colors.map((option) => ({ ...option, available: choiceAvailable(product, { color: option, capacity }) }))} value={color.id} onChange={(colorId) => choose({ colorId })} />
        </div>
      )}
      {available && <p className="mt-6 mb-3"><span className="font-medium text-green">Disponible</span><span className="block text-sm text-muted">Nous confirmons le délai sur WhatsApp avant le paiement.</span></p>}
      <div className={available ? '' : 'mt-6'}><AddToCart key={`${capacity?.id} ${color?.id}`} product={{ id: product.id, ...choiceIds(choice), name, available }} /></div>
    </>
  );
}
