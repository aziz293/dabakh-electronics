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

export function choiceStock(product: Product, { color, capacity }: Choice) {
  if (capacity) return color ? (capacity.stocks[color.id] ?? 0) : capacity.stock;
  return (color ?? product).stock;
}

/** Ajoute (ou retire) des unités à un choix précis, puis remet les totaux à jour. */
export function moveStock(product: Product, choice: Choice, delta: number) {
  const { color, capacity } = choice;
  const next = choiceStock(product, choice) + delta;
  if (capacity && color) capacity.stocks[color.id] = next;
  else (capacity ?? color ?? product).stock = next;
  syncTotals(product);
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Le stock saisi est celui du choix le plus précis : capacité et couleur, capacité seule, ou couleur seule.
 * Les autres en sont la somme. Le prix du produit est celui de sa capacité la moins chère.
 */
export function syncTotals(product: Product) {
  const { colors, capacities } = product;
  if (capacities.length) {
    if (colors.length) {
      for (const capacity of capacities) {
        capacity.stocks = Object.fromEntries(colors.map(({ id }) => [id, capacity.stocks[id] ?? 0]));
        capacity.stock = sum(Object.values(capacity.stocks));
      }
      for (const color of colors) color.stock = sum(capacities.map(({ stocks }) => stocks[color.id]));
    } else {
      for (const capacity of capacities) capacity.stocks = {};
    }
    const cheapest = capacities.reduce((best, capacity) => (capacity.price < best.price ? capacity : best));
    product.price = cheapest.price;
    product.oldPrice = cheapest.oldPrice;
  }
  const parts = capacities.length ? capacities : colors;
  if (parts.length) product.stock = sum(parts.map(({ stock }) => stock));
}
