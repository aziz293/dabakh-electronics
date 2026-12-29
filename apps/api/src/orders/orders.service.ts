import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Order, OrderItem, type OrderStatus } from '../entities/order.entity.js';
import { Product } from '../entities/product.entity.js';
import type { User } from '../entities/user.entity.js';
import { receiptPdf } from '../pdf/receipt.js';
import type { CreateOrderDto, CreateSaleDto, OrdersQueryDto } from './orders.dto.js';

const PAGE_SIZE = 20;

@Injectable()
export class OrdersService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
  ) {}

  create(dto: CreateOrderDto, user?: User) {
    const quantities = new Map<string, number>();
    for (const { productId, quantity } of dto.items) quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    return this.db.transaction(async (tx) => {
      const products = await tx.findBy(Product, { id: In([...quantities.keys()]), active: true });
      if (products.length !== quantities.size) throw new ConflictException('Un article de votre panier n’est plus en vente. Actualisez votre panier.');

      // Toujours dans le même ordre, pour que deux commandes simultanées ne se bloquent pas.
      products.sort((a, b) => a.id.localeCompare(b.id));
      for (const product of products) await takeStock(tx, product, quantities.get(product.id)!, 'Actualisez votre panier.');

      const items = products.map((product) =>
        tx.create(OrderItem, { productId: product.id, name: product.name, unitPrice: product.price, quantity: quantities.get(product.id)!, condition: product.condition, warrantyMonths: product.warrantyMonths }),
      );
      const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const order = await tx.save(
        tx.create(Order, {
          number: orderNumber(),
          customerName: dto.customerName,
          phone: dto.phone,
          note: dto.note || null,
          status: 'pending',
          total,
          soldAt: null,
          user: user ?? null,
          items,
        }),
      );
      return present(order);
    });
  }

  async mine(user: User) {
    const orders = await this.orders.find({ where: { user: { id: user.id } }, relations: { items: true }, order: { createdAt: 'DESC' }, take: 100 });
    return orders.map(present);
  }

  /** L'identifiant, aléatoire et connu du seul client, sert de clé d'accès au reçu. */
  async receipt(id: string) {
    const order = await this.orders.findOne({ where: { id, status: 'sold' }, relations: { items: true } });
    if (!order) throw new NotFoundException('Reçu introuvable.');
    return { name: `recu-${order.number}.pdf`, data: await receiptPdf(order) };
  }

  // --- administration

  async list({ status, page = 1 }: OrdersQueryDto) {
    const [orders, total] = await this.orders.findAndCount({
      where: status ? { status } : {},
      relations: { items: true },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    });
    return { items: orders.map(present), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }

  /** Vente conclue hors du site : elle est enregistrée directement comme vendue, au prix saisi. */
  createSale(dto: CreateSaleDto) {
    const today = new Date().toISOString().slice(0, 10); // Dakar est à l'heure UTC.
    const soldAt = dto.soldOn === today ? new Date() : new Date(`${dto.soldOn}T12:00:00Z`);
    if (soldAt.toISOString().slice(0, 10) !== dto.soldOn) throw new BadRequestException('Date de vente invalide.');
    if (dto.soldOn > today) throw new BadRequestException('La date de vente ne peut pas être dans le futur.');
    const total = dto.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    if (total > 2_000_000_000) throw new BadRequestException('Le total est trop élevé. Vérifiez les prix et les quantités.');

    const quantities = new Map<string, number>();
    for (const { productId, quantity } of dto.items) if (productId) quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    return this.db.transaction(async (tx) => {
      const products = await tx.findBy(Product, { id: In([...quantities.keys()]) });
      if (products.length !== quantities.size) throw new ConflictException('Un article n’est plus au catalogue. Actualisez la page.');
      products.sort((a, b) => a.id.localeCompare(b.id));
      for (const product of products) await takeStock(tx, product, quantities.get(product.id)!, 'Corrigez le stock du produit ou décochez « Retirer du stock ».');
      const order = await tx.save(
        tx.create(Order, {
          number: orderNumber(),
          customerName: dto.customerName,
          phone: dto.phone ?? null,
          note: dto.note || null,
          status: 'sold',
          inStore: true,
          total,
          soldAt,
          user: null,
          items: dto.items.map(({ productId, condition, warrantyMonths, ...line }) => tx.create(OrderItem, { ...line, productId: productId ?? null, condition: condition ?? null, warrantyMonths: warrantyMonths ?? null })),
        }),
      );
      return present(order);
    });
  }

  updateStatus(id: string, status: OrderStatus) {
    return this.db.transaction(async (tx) => {
      const order = await tx.findOne(Order, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!order) throw new NotFoundException('Commande introuvable.');
      // Une vente saisie à la main peut contenir une erreur : on peut l'annuler, son reçu n'est alors plus valable.
      const correction = order.inStore && order.status === 'sold' && status === 'cancelled';
      if (order.status !== 'pending' && !correction) throw new BadRequestException('Cette commande est déjà terminée.');
      if (status === 'pending') throw new BadRequestException('Ce changement de statut n’est pas possible.');
      order.items = await tx.findBy(OrderItem, { order: { id } });
      if (status === 'cancelled') {
        for (const item of order.items) if (item.productId) await tx.increment(Product, { id: item.productId }, 'stock', item.quantity);
      }
      if (status === 'sold') order.soldAt = new Date();
      await tx.update(Order, { id }, { status, soldAt: order.soldAt });
      order.status = status;
      return present(order);
    });
  }

  async stats() {
    const [totals] = await this.db.query(
      `SELECT COALESCE(SUM(total) FILTER (WHERE status = 'sold' AND "soldAt" >= now() - interval '30 days'), 0)::float AS revenue,
              COUNT(*) FILTER (WHERE status = 'pending' AND "createdAt" >= now() - interval '30 days')::int AS pending,
              COUNT(*) FILTER (WHERE status = 'sold' AND "soldAt" >= now() - interval '30 days')::int AS sold
       FROM orders`,
    );
    const lowStock = await this.db.query('SELECT id, name, stock FROM products WHERE active AND stock <= 3 ORDER BY stock, name LIMIT 8');
    return { ...totals, lowStock };
  }
}

/** Retire l'article du stock seulement s'il en reste assez, même si plusieurs ventes arrivent en même temps. */
async function takeStock(tx: EntityManager, product: Product, quantity: number, advice: string) {
  const { affected } = await tx
    .createQueryBuilder()
    .update(Product)
    .set({ stock: () => '"stock" - :quantity' })
    .where('id = :id AND stock >= :quantity', { id: product.id, quantity })
    .execute();
  if (!affected) throw new ConflictException(`Stock insuffisant pour « ${product.name} ». ${advice}`);
}

function orderNumber() {
  // Sans 0/O ni 1/I : le numéro peut être dicté au téléphone.
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return 'DK-' + Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('');
}

function present(order: Order) {
  const { user: _user, items, ...fields } = order;
  return {
    ...fields,
    items: items.map(({ id, name, unitPrice, quantity, productId, condition, warrantyMonths }) => ({ id, name, unitPrice, quantity, productId, condition, warrantyMonths })),
  };
}
