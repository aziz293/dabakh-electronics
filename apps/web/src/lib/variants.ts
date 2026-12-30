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

/** Vrai si ce choix peut être commandé. Pour un choix incomplet : s'il reste au moins une version disponible. */
export function choiceAvailable(product: Product, { color, capacity }: Choice) {
  const colors = color ? [color] : product.colors;
  const capacities = capacity ? [capacity] : product.capacities;
  const offered = (without: string[]) => !colors.length || colors.some(({ id, available }) => available && !without.includes(id));
  return product.available && (capacities.length ? capacities.some(({ available, without }) => available && offered(without)) : offered([]));
}

/** Complète un choix par la première option disponible. */
export function defaultChoice(product: Product, { color, capacity }: Choice): Choice {
  const { capacities } = product;
  const size = capacity ?? capacities.find((option) => choiceAvailable(product, { color, capacity: option })) ?? capacities.find((option) => choiceAvailable(product, { capacity: option })) ?? capacities[0];
  return { capacity: size, color: color ?? firstColor(product, size) };
}

export const firstColor = (product: Product, capacity?: ProductCapacity) => product.colors.find((color) => choiceAvailable(product, { color, capacity })) ?? product.colors[0];

/** Le produit tel que choisi : nom complet, prix, disponibilité, teinte et photos. */
export function inChoice(product: Product, choice: Choice): Product {
  const { color, capacity } = choice;
  return {
    ...product,
    name: [product.name, capacity?.name, color?.name].filter(Boolean).join(', '),
    available: choiceAvailable(product, choice),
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
