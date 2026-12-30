'use client';

import { Pause, Play } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { tilt } from '@/lib/motion';
import type { Product } from '@/lib/types';
import { mainPhoto, priceFrom } from '@/lib/variants';
import { Device } from './device';

const DELAY = 4500;

/** Les produits vedettes défilent dans le bouton « power » du logo. Une pression passe au produit suivant. */
export function Hero({ products }: { products: Product[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const count = products.length;
  const product = products[index];
  const photo = product && mainPhoto(product);

  // Pas de défilement automatique pour qui a demandé moins d'animations.
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false); }, []);

  useEffect(() => {
    if (!playing || held || count < 2) return;
    const timer = setTimeout(() => setIndex((index + 1) % count), DELAY);
    return () => clearTimeout(timer);
  }, [playing, held, index, count]);

  return (
    <section className="overflow-hidden bg-forest text-white">
      <div className="wrap grid items-center gap-x-10 gap-y-6 pt-12 pb-12 lg:grid-cols-[1.05fr_1fr] lg:py-14">
        <div>
          <h1 className="rise max-w-xl text-[2.6rem] leading-[1.04] sm:text-6xl lg:text-[4.25rem]">Votre prochain appareil est à une pression.</h1>
          <p className="rise mt-6 max-w-md [animation-delay:120ms] text-lg text-white/80">Téléphones, ordinateurs et accessoires, livrés à Dakar et partout au Sénégal, ou à retirer sur place.</p>
          <div className="rise mt-8 flex flex-wrap gap-3 [animation-delay:220ms]">
            <Link href="/boutique" className="btn-sun">Voir la boutique</Link>
            <Link href="/boutique?promo=1" className="btn border border-white/30 hover:border-sun hover:text-sun">Voir les promotions</Link>
          </div>
        </div>
        {product && (
          <div
            role="group" aria-roledescription="carrousel" aria-label="Produits vedettes" className="mx-auto w-full max-w-120"
            onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)}
            onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
          >
            <div className="relative aspect-square" {...tilt}>
              <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
                <path d="M146 68A158 158 0 1 0 254 68" transform="translate(0 6)" stroke="#0A5C46" strokeWidth="44" strokeLinecap="round" pathLength={1} className="draw" />
              </svg>
              <button type="button" onClick={() => setIndex((index + 1) % count)} aria-label="Produit suivant" className="press absolute top-[4%] left-1/2 h-[23%] w-[10.5%] -translate-x-1/2 rounded-full bg-sun transition-[background,scale] hover:bg-sun-soft active:scale-95" />
              <Link key={product.id} href={`/produit/${product.slug}`} tabIndex={-1} aria-hidden className="power-on slide absolute inset-x-[21%] top-[30%] block">
                {/* Le flottement s'arrête avec le bouton pause. */}
                <span className={`block ${playing ? 'float' : ''}`}><span className="tilt block rounded-2xl">{photo
                  ? <Image src={photo} alt="" width={600} height={600} sizes="(min-width: 1024px) 320px, 60vw" className="aspect-square w-full rounded-2xl bg-white object-contain" />
                  : <Device kind={product.illustration} color={product.color} className="w-full" />}</span></span>
              </Link>
            </div>
            <div className="mt-6 text-center" aria-live={playing && !held ? 'off' : 'polite'}>
              <p className="text-sm text-white/70">Produit vedette</p>
              <Link href={`/produit/${product.slug}`} className="block truncate font-display text-lg font-medium hover:text-sun">{product.name}</Link>
              <p className="font-display text-sun-soft">{priceFrom(product)}</p>
            </div>
            {count > 1 && (
              <div className="mt-2 flex items-center justify-center">
                {products.map(({ id, name }, i) => (
                  <button key={id} type="button" onClick={() => setIndex(i)} aria-label={name} aria-current={i === index} className="group grid h-11 w-7 place-items-center">
                    <span className="h-2 w-2 rounded-full bg-white/35 transition-all group-hover:bg-white group-aria-[current=true]:w-5 group-aria-[current=true]:bg-sun" />
                  </button>
                ))}
                <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Arrêter le défilement' : 'Lancer le défilement'} className="ml-1 grid size-11 place-items-center rounded-full text-white/75 hover:text-sun">{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
