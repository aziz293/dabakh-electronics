import { money } from './format';
import type { Product, ProductCapacity, ProductColor } from './types';

export interface Choice { color?: ProductColor; capacity?: ProductCapacity }
export interface ChoiceIds { colorId?: string; capacityId?: string }

export const findChoice = ({ colors, capacities }: Product, { colorId, capacityId }: ChoiceIds): Choice => ({
  color: colors.find(({ id }) => id === colorId),
  capacity: capacities.find(({ id }) => id === capacityId),
});
export const choiceIds = ({ color, capacity }: Choice): ChoiceIds => ({ colorId: color?.id, capacityId: capacity?.id });

/** Vrai si le client a choisi tout ce que ce produit propose. */
export const isComplete = ({ colors, capacities }: Product, { color, capacity }: Choice) => (!colors.length || !!color) && (!capacities.length || !!capacity);

export function choiceStock(product: Product, { color, capacity }: Choice) {
  if (capacity) return color ? (capacity.stocks[color.id] ?? 0) : capacity.stock;
  return (color ?? product).stock;
}

/** Complète un choix par la première option en stock. */
export function defaultChoice(product: Product, { color, capacity }: Choice): Choice {
  const { colors, capacities } = product;
  const size = capacity ?? capacities.find((option) => choiceStock(product, { color, capacity: option }) > 0) ?? capacities.find(({ stock }) => stock > 0) ?? capacities[0];
  return { capacity: size, color: color ?? firstColor(product, size) };
}

export const firstColor = (product: Product, capacity?: ProductCapacity) => product.colors.find((color) => choiceStock(product, { color, capacity }) > 0) ?? product.colors[0];

/** Le produit tel que choisi : nom complet, prix, stock, teinte et photos. */
export function inChoice(product: Product, choice: Choice): Product {
  const { color, capacity } = choice;
  return {
    ...product,
    name: [product.name, capacity?.name, color?.name].filter(Boolean).join(', '),
    stock: choiceStock(product, choice),
    ...(capacity && { price: capacity.price, oldPrice: capacity.oldPrice }),
    // Sans photo de cette couleur, on garde les photos communes ; sans aucune photo, l'illustration prend la teinte.
    ...(color && { color: color.hex, images: color.images.length ? color.images : product.images }),
  };
}

/** Adresse de la fiche, avec le choix déjà fait. */
export function productUrl({ slug }: Pick<Product, 'slug'>, { colorId, capacityId }: ChoiceIds = {}) {
  const query = new URLSearchParams({ ...(capacityId && { capacite: capacityId }), ...(colorId && { couleur: colorId }) }).toString();
  return `/produit/${slug}${query && `?${query}`}`;
}

/** Photo principale, prise dans une couleur si le produit n'a pas de photo commune. */
export const mainPhoto = ({ images, colors }: Pick<Product, 'images' | 'colors'>): string | undefined => images[0] ?? colors.find((color) => color.images.length)?.images[0];

const pricesVary = ({ capacities }: Pick<Product, 'capacities'>) => new Set(capacities.map(({ price }) => price)).size > 1;
/** « Dès 595 000 F CFA » quand le prix dépend de la capacité. */
export const priceFrom = (product: Pick<Product, 'price' | 'capacities'>) => `${pricesVary(product) ? 'Dès ' : ''}${money(product.price)}`;
