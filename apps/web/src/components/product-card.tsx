'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { CONDITION, discount, money } from '@/lib/format';
import { revealOnScroll, tilt } from '@/lib/motion';
import type { Product } from '@/lib/types';
import { choiceAvailable, findChoice, firstColor, inChoice, priceFrom, productUrl } from '@/lib/variants';
import { QuickAdd } from './add-to-cart';
import { CompareToggle } from './compare';
import { ProductVisual } from './product-visual';
import { Swatches } from './swatches';

/** delay : décalage d'apparition dans la rangée. */
export function ProductCard({ product, delay = 0 }: { product: Product; delay?: number }) {
  const [chosen, setChosen] = useState<string>();
  const color = findChoice(product, { colorId: chosen }).color ?? firstColor(product);
  const reveal = useCallback((element: HTMLElement | null) => (element ? revealOnScroll(element, delay) : undefined), [delay]);
  const shown = inChoice(product, { color });
  return (
    <article ref={reveal} {...tilt} className="group relative flex flex-col">
      <div className="relative">
        <ProductVisual product={color ? { ...shown, colors: [] } : shown} className="rounded-2xl" />
        {product.oldPrice && <span className="absolute top-3 left-3 rounded-full bg-forest px-2.5 py-1 font-display text-sm font-medium text-sun">−{discount(product.price, product.oldPrice)} %</span>}
        <CompareToggle compact item={{ slug: product.slug, name: product.name, category: product.category.slug }} />
        {!shown.available && <span className="absolute top-3 right-3 rounded-full bg-white px-2.5 py-1 text-sm font-medium">Indisponible</span>}
      </div>
      <div className="flex flex-1 flex-col pt-3.5">
        <p className="text-sm text-muted">{product.brand}{product.condition && `, ${CONDITION[product.condition].toLowerCase()}`}</p>
        <h3 className="mt-0.5 font-medium leading-snug tracking-normal group-hover:text-green">
          <Link href={productUrl(product, { colorId: chosen })} className="after:absolute after:inset-0 after:rounded-2xl">{product.name}</Link>
        </h3>
        {product.colors.length > 1 && <div className="relative z-10 mt-1 self-start"><Swatches small colors={product.colors.map((option) => ({ ...option, available: choiceAvailable(product, { color: option }) }))} value={color?.id} onChange={setChosen} /></div>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <p className="font-display leading-tight">
            {product.oldPrice && <s className="block text-sm text-muted">{money(product.oldPrice)}</s>}
            <span className="whitespace-nowrap font-semibold tracking-tight sm:text-lg">{priceFrom(product)}</span>
          </p>
          {/* Le prix dépend de la capacité : elle se choisit sur la fiche. */}
          {product.capacities.length
            ? shown.available && <Link href={productUrl(product, { colorId: chosen })} aria-label={`Choisir la capacité, ${product.name}`} className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-sun text-forest transition-colors hover:bg-forest hover:text-sun sm:size-11"><ArrowRight className="size-5" strokeWidth={2.5} /></Link>
            : <QuickAdd product={{ id: product.id, colorId: color?.id, name: shown.name, available: shown.available }} />}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, columns = 4 }: { products: Product[]; columns?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 ${columns === 4 ? 'lg:grid-cols-4' : ''}`}>
      {products.map((product, i) => <ProductCard key={product.id} product={product} delay={(i % columns) * 80} />)}
    </div>
  );
}
