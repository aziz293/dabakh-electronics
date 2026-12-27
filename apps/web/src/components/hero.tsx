'use client';

import Link from 'next/link';
import { useState } from 'react';
import { money } from '@/lib/format';
import type { Product } from '@/lib/types';
import { Device } from './device';

/** Le bouton « power » du logo, grandeur nature : chaque pression allume un autre produit. */
export function Hero({ products }: { products: Product[] }) {
  const [index, setIndex] = useState(0);
  const product = products[index];
  return (
    <section className="overflow-hidden bg-forest text-white">
      <div className="wrap grid items-center gap-x-10 gap-y-6 pt-12 pb-14 lg:grid-cols-[1.05fr_1fr] lg:py-16">
        <div>
          <h1 className="max-w-xl text-[2.6rem] leading-[1.04] sm:text-6xl lg:text-[4.25rem]">Votre prochain appareil est à une pression.</h1>
          <p className="mt-6 max-w-md text-lg text-white/80">Téléphones, ordinateurs et accessoires, livrés à Dakar et partout au Sénégal. Vous payez à la livraison.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/boutique" className="btn-sun">Voir la boutique</Link>
            <Link href="/boutique?promo=1" className="btn border border-white/30 hover:border-sun hover:text-sun">Voir les promotions</Link>
          </div>
        </div>
        {product && (
          <div className="mx-auto w-full max-w-120">
            <div className="relative aspect-square">
              <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
                <path d="M146 68A158 158 0 1 0 254 68" transform="translate(0 6)" stroke="#0A5C46" strokeWidth="44" strokeLinecap="round" />
              </svg>
              <button type="button" onClick={() => setIndex((index + 1) % products.length)} aria-label="Allumer un autre produit" className="group absolute top-[4%] left-1/2 h-[23%] w-[10.5%] -translate-x-1/2 rounded-full bg-sun transition-[background,scale] hover:bg-sun-soft active:scale-95" />
              <Link key={product.id} href={`/produit/${product.slug}`} aria-label={product.name} className="power-on rise absolute inset-x-[21%] top-[30%] block">
                {product.images[0]
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={product.images[0]} alt="" className="aspect-square w-full rounded-2xl bg-white object-contain" />
                  : <Device kind={product.illustration} color={product.color} className="w-full" />}
              </Link>
            </div>
            <div className="mt-6 text-center" aria-live="polite">
              <Link href={`/produit/${product.slug}`} className="font-display text-lg font-medium hover:text-sun">{product.name}</Link>
              <p className="font-display text-sun-soft">{money(product.price)}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
