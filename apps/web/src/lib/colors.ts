import type { Product, ProductColor } from './types';

export const colorOf = (product: Pick<Product, 'colors'>, id?: string | null) => product.colors.find((color) => color.id === id);

/** Couleur montrée en premier : la première en stock. */
export const firstColor = ({ colors }: Pick<Product, 'colors'>) => colors.find(({ stock }) => stock > 0) ?? colors[0];

/** Le produit tel qu'il est dans cette couleur : nom, stock, teinte et photos. */
export function inColor<T extends Pick<Product, 'name' | 'stock' | 'color' | 'images'>>(product: T, color?: ProductColor): T {
  if (!color) return product;
  // Sans photo de cette couleur, on garde les photos communes ; sans aucune photo, l'illustration prend la teinte.
  return { ...product, name: `${product.name}, ${color.name}`, stock: color.stock, color: color.hex, images: color.images.length ? color.images : product.images };
}

/** Photo principale, prise dans une couleur si le produit n'a pas de photo commune. */
export const mainPhoto = ({ images, colors }: Pick<Product, 'images' | 'colors'>): string | undefined => images[0] ?? colors.find((color) => color.images.length)?.images[0];
