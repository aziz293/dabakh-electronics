'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { ProductVisual } from './product-visual';

export function Gallery({ product }: { product: Product }) {
  const [current, setCurrent] = useState(0);
  const shown = { ...product, colors: [], images: product.images.slice(current, current + 1) };
  return (
    <div className="power-on">
      <ProductVisual product={shown} sizes="(min-width: 1024px) 600px, 100vw" className={`rounded-3xl ${product.images.length ? 'border border-line' : ''}`} />
      {product.images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {product.images.map((image, i) => (
            <button key={image} type="button" onClick={() => setCurrent(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === current} className="size-18 overflow-hidden rounded-xl border-2 border-line aria-pressed:border-green">
              <Image src={image} alt="" width={72} height={72} className="size-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
