import type { Product } from '@/lib/types';
import { mainPhoto } from '@/lib/variants';
import { Device } from './device';
import { FadeImage } from './fade-image';

/** Photo du produit si elle existe, sinon son illustration, sur un fond teinté par sa couleur. */
export function ProductVisual({ product, className = '', inset = 'p-[13%]', sizes = '(min-width: 1024px) 300px, 50vw' }: { product: Pick<Product, 'name' | 'images' | 'illustration' | 'color'> & Partial<Pick<Product, 'colors'>>; className?: string; inset?: string; sizes?: string }) {
  const photo = mainPhoto({ images: product.images, colors: product.colors ?? [] });
  return (
    <div
      className={`tilt wake relative flex aspect-square items-center justify-center overflow-hidden ${className}`}
      style={{ background: photo ? '#fff' : `color-mix(in oklab, ${product.color} 13%, #e9f0ec)` }}
    >
      {photo ? (
        <FadeImage src={photo} alt={product.name} sizes={sizes} />
      ) : (
        <Device kind={product.illustration} color={product.color} className={`size-full ${inset}`} />
      )}
    </div>
  );
}
