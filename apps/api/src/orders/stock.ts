import { BadRequestException, ConflictException } from '@nestjs/common';
import { In, type EntityManager } from 'typeorm';
import { type ChoiceIds, choiceName, choiceStock, findChoice, moveStock } from '../catalog/variants.js';
import { Product } from '../entities/product.entity.js';

interface Line extends ChoiceIds {
  productId?: string | null;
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
  Promise.all([...products.values()].map(({ id, stock, colors, capacities }) => tx.update(Product, { id }, { stock, colors, capacities })));

/** Retire les articles du stock, ou refuse toute la vente s'il en manque un. */
export async function takeStock(tx: EntityManager, lines: Line[], { advice, missing, activeOnly }: { advice: string; missing: string; activeOnly: boolean }) {
  const products = await lock(tx, lines);
  for (const { productId, quantity, ...ids } of lines) {
    if (!productId) continue;
    const product = products.get(productId);
    if (!product || (activeOnly && !product.active)) throw new ConflictException(missing);
    const choice = findChoice(product, ids);
    if (!choice.capacity && (product.capacities.length || ids.capacityId)) throw new BadRequestException(`Choisissez une capacité disponible pour « ${product.name} ».`);
    if (!choice.color && (product.colors.length || ids.colorId)) throw new BadRequestException(`Choisissez une couleur disponible pour « ${product.name} ».`);
    if (choiceStock(product, choice) < quantity) throw new ConflictException(`Stock insuffisant pour « ${choiceName(product, choice)} ». ${advice}`);
    moveStock(product, choice, -quantity);
  }
  await save(tx, products);
  return products;
}

/** Remet les articles en stock. Une couleur ou une capacité supprimée depuis n'a plus de stock où revenir : elle est ignorée. */
export async function returnStock(tx: EntityManager, lines: Line[]) {
  const products = await lock(tx, lines);
  for (const { productId, quantity, ...ids } of lines) {
    const product = productId ? products.get(productId) : undefined;
    if (!product) continue;
    const choice = findChoice(product, ids);
    if ((product.colors.length && !choice.color) || (product.capacities.length && !choice.capacity)) continue;
    moveStock(product, choice, quantity);
  }
  await save(tx, products);
}
