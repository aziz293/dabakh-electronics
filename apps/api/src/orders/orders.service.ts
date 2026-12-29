import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { DataSource, In, Repository } from 'typeorm';
import { Order, OrderItem, type OrderStatus } from '../entities/order.entity.js';
import { Product } from '../entities/product.entity.js';
import type { User } from '../entities/user.entity.js';
import { receiptPdf } from '../pdf/receipt.js';
import type { CreateOrderDto, OrdersQueryDto } from './orders.dto.js';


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
      for (const product of products) {
        const quantity = quantities.get(product.id)!;
        const { affected } = await tx
          .createQueryBuilder()
          .update(Product)
          .set({ stock: () => '"stock" - :quantity' })
          .where('id = :id AND stock >= :quantity', { id: product.id, quantity })
          .execute();
        if (!affected) throw new ConflictException(`Stock insuffisant pour « ${product.name} ». Actualisez votre panier.`);
      }

      const items = products.map((product) =>
        tx.create(OrderItem, { productId: product.id, name: product.name, unitPrice: product.price, quantity: quantities.get(product.id)! }),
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

  updateStatus(id: string, status: OrderStatus) {
    return this.db.transaction(async (tx) => {
      const order = await tx.findOne(Order, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!order) throw new NotFoundException('Commande introuvable.');
      if (order.status !== 'pending') throw new BadRequestException('Cette commande est déjà terminée.');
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
      `SELECT COALESCE(SUM(total) FILTER (WHERE status = 'sold'), 0)::float AS revenue,
              COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
              COUNT(*) FILTER (WHERE status = 'sold')::int AS sold
       FROM orders WHERE "createdAt" >= now() - interval '30 days'`,
    );
    const lowStock = await this.db.query('SELECT id, name, stock FROM products WHERE active AND stock <= 3 ORDER BY stock, name LIMIT 8');
    return { ...totals, lowStock };
  }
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
    items: items.map(({ id, name, unitPrice, quantity, productId }) => ({ id, name, unitPrice, quantity, productId })),
  };
}
