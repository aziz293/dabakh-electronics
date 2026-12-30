import { BadRequestException, ConflictException } from '@nestjs/common';
import { In, type EntityManager } from 'typeorm';
import { Product } from '../entities/product.entity.js';

interface Line {
  productId?: string | null;
  colorId?: string | null;
  quantity: number;
}

/** Verrouille les produits, toujours dans le même ordre pour que deux ventes simultanées ne se bloquent pas. */
async function lock(tx: EntityManager, lines: Line[]) {
  const ids = [...new Set(lines.flatMap(({ productId }) => productId ?? []))];
  if (!ids.length) return new Map<string, Product>();
  const products = await tx.find(Product, { where: { id: In(ids) }, order: { id: 'ASC' }, loadEagerRelations: false, lock: { mode: 'pessimistic_write' } });
  return new Map(products.map((product) => [product.id, product]));
}

const save = (tx: EntityManager, products: Map<string, Product>) =>
  Promise.all([...products.values()].map(({ id, stock, colors }) => tx.update(Product, { id }, { stock, colors })));

export const colorOf = (product: Product, colorId?: string | null) => product.colors.find(({ id }) => id === colorId);

/** Retire les articles du stock, ou refuse toute la vente s'il en manque un. */
export async function takeStock(tx: EntityManager, lines: Line[], { advice, missing, activeOnly }: { advice: string; missing: string; activeOnly: boolean }) {
  const products = await lock(tx, lines);
  for (const { productId, colorId, quantity } of lines) {
    if (!productId) continue;
    const product = products.get(productId);
    if (!product || (activeOnly && !product.active)) throw new ConflictException(missing);
    const color = colorOf(product, colorId);
    if (!color && (product.colors.length || colorId)) throw new BadRequestException(`Choisissez une couleur disponible pour « ${product.name} ».`);
    if ((color ?? product).stock < quantity) throw new ConflictException(`Stock insuffisant pour « ${product.name}${color ? `, ${color.name}` : ''} ». ${advice}`);
    product.stock -= quantity;
    if (color) color.stock -= quantity;
  }
  await save(tx, products);
  return products;
}

/** Remet les articles en stock. Une couleur supprimée depuis n'a plus de stock où revenir : elle est ignorée. */
export async function returnStock(tx: EntityManager, lines: Line[]) {
  const products = await lock(tx, lines);
  for (const { productId, colorId, quantity } of lines) {
    const product = productId ? products.get(productId) : undefined;
    if (!product) continue;
    const color = colorOf(product, colorId);
    if (product.colors.length && !color) continue;
    product.stock += quantity;
    if (color) color.stock += quantity;
  }
  await save(tx, products);
}
