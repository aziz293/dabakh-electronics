'use client';

import Link from 'next/link';
import { useState } from 'react';
import { colorOf, firstColor, inColor } from '@/lib/colors';
import { CONDITION, discount, money } from '@/lib/format';
import type { Product } from '@/lib/types';
import { QuickAdd } from './add-to-cart';
import { CompareToggle } from './compare';
import { ProductVisual } from './product-visual';
import { Swatches } from './swatches';

export function ProductCard({ product }: { product: Product }) {
  const [chosen, setChosen] = useState<string>();
  const color = colorOf(product, chosen) ?? firstColor(product);
  const shown = inColor(product, color);
  return (
    <article className="group relative flex flex-col">
      <div className="relative">
        <ProductVisual product={color ? { ...shown, colors: [] } : shown} className="rounded-2xl" />
        {product.oldPrice && <span className="absolute top-3 left-3 rounded-full bg-forest px-2.5 py-1 font-display text-sm font-medium text-sun">−{discount(product.price, product.oldPrice)} %</span>}
        <CompareToggle compact item={{ slug: product.slug, name: product.name, category: product.category.slug }} />
        {!shown.stock && <span className="absolute top-3 right-3 rounded-full bg-white px-2.5 py-1 text-sm font-medium">Rupture</span>}
      </div>
      <div className="flex flex-1 flex-col pt-3.5">
        <p className="text-sm text-muted">{product.brand}{product.condition && `, ${CONDITION[product.condition].toLowerCase()}`}</p>
        <h3 className="mt-0.5 font-medium leading-snug tracking-normal group-hover:text-green">
          <Link href={`/produit/${product.slug}${chosen ? `?couleur=${chosen}` : ''}`} className="after:absolute after:inset-0 after:rounded-2xl">{product.name}</Link>
        </h3>
        {product.colors.length > 1 && <div className="relative z-10 mt-1 self-start"><Swatches small colors={product.colors} value={color?.id} onChange={setChosen} /></div>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <p className="font-display leading-tight">
            {product.oldPrice && <s className="block text-sm text-muted">{money(product.oldPrice)}</s>}
            <span className="whitespace-nowrap font-semibold tracking-tight sm:text-lg">{money(product.price)}</span>
          </p>
          <QuickAdd product={{ id: product.id, colorId: color?.id, name: shown.name, stock: shown.stock }} />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, columns = 4 }: { products: Product[]; columns?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 ${columns === 4 ? 'lg:grid-cols-4' : ''}`}>
      {products.map((product) => <ProductCard key={product.id} product={product} />)}
    </div>
  );
}
