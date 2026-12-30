'use client';

import { createContext, use, useState } from 'react';
import { colorOf, firstColor, inColor } from '@/lib/colors';
import type { Product, ProductColor } from '@/lib/types';
import { AddToCart } from './add-to-cart';
import { Gallery } from './gallery';
import { Swatches } from './swatches';

const Context = createContext<{ product: Product; color?: ProductColor; choose: (id: string) => void } | null>(null);

function useChoice() {
  const choice = use(Context);
  if (!choice) throw new Error('À utiliser dans ColorChoice');
  return choice;
}

/** Partage la couleur choisie entre les photos et le bouton d'achat de la fiche. */
export function ColorChoice({ product, initial, children }: { product: Product; initial?: string; children: React.ReactNode }) {
  const [id, setId] = useState(() => (colorOf(product, initial) ?? firstColor(product))?.id);
  function choose(next: string) {
    setId(next);
    // L'adresse suit la couleur : on peut partager ou actualiser la page.
    window.history.replaceState(null, '', `?couleur=${next}`);
  }
  return <Context value={{ product, color: colorOf(product, id), choose }}>{children}</Context>;
}

export function ColorGallery() {
  const { product, color } = useChoice();
  // La clé relance l'allumage de l'écran et revient à la première photo.
  return <Gallery key={color?.id} product={inColor(product, color)} />;
}

export function Purchase() {
  const { product, color, choose } = useChoice();
  const { stock, name } = inColor(product, color);
  return (
    <>
      {color && (
        <div className="mt-6">
          <p className="mb-1.5" aria-live="polite">Couleur : <strong className="font-medium">{color.name}</strong></p>
          <Swatches colors={product.colors} value={color.id} onChange={choose} />
        </div>
      )}
      {stock > 0 && <p className={`mt-6 mb-3 font-medium ${stock <= 3 ? 'text-alert' : 'text-green'}`}>{stock <= 3 ? `Plus que ${stock} en stock` : 'En stock'}</p>}
      <div className={stock ? '' : 'mt-6'}><AddToCart key={color?.id} product={{ id: product.id, colorId: color?.id, name, stock }} /></div>
    </>
  );
}
