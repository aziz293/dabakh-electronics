import type { Product, ProductCapacity, ProductColor } from '../entities/product.entity.js';

export interface Choice {
  color?: ProductColor;
  capacity?: ProductCapacity;
}
export interface ChoiceIds {
  colorId?: string | null;
  capacityId?: string | null;
}

export const findChoice = ({ colors, capacities }: Product, { colorId, capacityId }: ChoiceIds): Choice => ({
  color: colors.find(({ id }) => id === colorId),
  capacity: capacities.find(({ id }) => id === capacityId),
});

/** « iPhone 16, 128 Go, Bleu » */
export const choiceName = (product: Product, { color, capacity }: Choice) => [product.name, capacity?.name, color?.name].filter(Boolean).join(', ');

/** Vrai si ce choix peut être commandé. Pour un choix incomplet : s'il reste au moins une version disponible. */
export function choiceAvailable(product: Product, { color, capacity }: Choice) {
  const colors = color ? [color] : product.colors;
  const capacities = capacity ? [capacity] : product.capacities;
  const offered = (without: string[]) => !colors.length || colors.some(({ id, available }) => available && !without.includes(id));
  return product.available && (capacities.length ? capacities.some(({ available, without }) => available && offered(without)) : offered([]));
}

/** Avec des capacités, le prix du produit est celui de la moins chère : il sert au tri et aux filtres. */
export function syncPrice(product: Product) {
  if (!product.capacities.length) return;
  const cheapest = product.capacities.reduce((best, capacity) => (capacity.price < best.price ? capacity : best));
  product.price = cheapest.price;
  product.oldPrice = cheapest.oldPrice;
}
