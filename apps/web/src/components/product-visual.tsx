import type { Product } from '@/lib/types';
import { Device } from './device';

/** Photo du produit si elle existe, sinon son illustration, sur un fond teinté par sa couleur. */
export function ProductVisual({ product, className = '', inset = 'p-[13%]' }: { product: Pick<Product, 'name' | 'images' | 'illustration' | 'color'>; className?: string; inset?: string }) {
  const [photo] = product.images;
  return (
    <div
      className={`flex aspect-square items-center justify-center overflow-hidden ${className}`}
      style={{ background: photo ? '#fff' : `color-mix(in oklab, ${product.color} 13%, #e9f0ec)` }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={product.name} loading="lazy" className="size-full object-contain" />
      ) : (
        <Device kind={product.illustration} color={product.color} className={`size-full ${inset}`} />
      )}
    </div>
  );
}
