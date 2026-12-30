'use client';

import { ZoomIn } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { tilt } from '@/lib/motion';
import type { Product } from '@/lib/types';
import { ProductVisual } from './product-visual';
import { Zoom } from './zoom';

export function Gallery({ product }: { product: Product }) {
  const { images } = product;
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState(false);
  // Autre couleur, autres photos : on revient à la première.
  const [previous, setPrevious] = useState(images);
  if (previous !== images) { setPrevious(images); setCurrent(0); }

  const shown = { ...product, colors: [], images: images.slice(current, current + 1) };
  return (
    <div className="power-on">
      <div className="relative" {...tilt}>
        <ProductVisual product={shown} sizes="(min-width: 1024px) 600px, 100vw" className={`rounded-3xl ${images.length ? 'border border-line' : ''}`} />
        {images.length > 0 && (
          <button type="button" onClick={() => setZoom(true)} aria-label="Voir la photo en grand" className="group absolute inset-0 cursor-zoom-in! rounded-3xl">
            <span className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-white text-green shadow-md transition-colors group-hover:bg-forest group-hover:text-white"><ZoomIn className="size-5" aria-hidden /></span>
          </button>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {images.map((image, i) => (
            <button key={image} type="button" onClick={() => setCurrent(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === current} className="size-18 overflow-hidden rounded-xl border-2 border-line transition-colors hover:border-leaf aria-pressed:border-green">
              <Image src={image} alt="" width={72} height={72} className="size-full object-contain" />
            </button>
          ))}
        </div>
      )}
      {zoom && images[current] && <Zoom images={images} name={product.name} current={current} onChange={setCurrent} onClose={() => setZoom(false)} />}
    </div>
  );
}
