import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { DataSource, In, Repository } from 'typeorm';
import { Order, OrderItem, type OrderStatus } from '../entities/order.entity.js';
import { Product } from '../entities/product.entity.js';
import type { User } from '../entities/user.entity.js';
import { DELIVERY_ZONES } from './delivery.js';
import type { CreateOrderDto, OrdersQueryDto, TrackOrderDto } from './orders.dto.js';

/** Étapes autorisées depuis chaque statut. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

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
    const zone = DELIVERY_ZONES.find(({ id }) => id === dto.zone)!;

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
      const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const order = await tx.save(
        tx.create(Order, {
          number: orderNumber(),
          customerName: dto.customerName,
          phone: dto.phone,
          zone: zone.id,
          address: dto.address,
          note: dto.note || null,
          paymentMethod: dto.paymentMethod,
          status: 'pending',
          subtotal,
          deliveryFee: zone.fee,
          total: subtotal + zone.fee,
          user: user ?? null,
          items,
        }),
      );
      return present(order);
    });
  }

  async track({ number, phone }: TrackOrderDto) {
    const order = await this.orders.findOne({ where: { number, phone }, relations: { items: true } });
    if (!order) throw new NotFoundException('Aucune commande ne correspond à ce numéro et à ce téléphone.');
    return present(order);
  }

  async mine(user: User) {
    const orders = await this.orders.find({ where: { user: { id: user.id } }, relations: { items: true }, order: { createdAt: 'DESC' }, take: 100 });
    return orders.map(present);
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
    return { items: orders.map((order) => ({ ...present(order), next: NEXT[order.status] })), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }

  updateStatus(id: string, status: OrderStatus) {
    return this.db.transaction(async (tx) => {
      const order = await tx.findOne(Order, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!order) throw new NotFoundException('Commande introuvable.');
      if (!NEXT[order.status].includes(status)) throw new BadRequestException('Ce changement de statut n’est pas possible.');
      order.items = await tx.findBy(OrderItem, { order: { id } });
      if (status === 'cancelled') {
        for (const item of order.items) if (item.productId) await tx.increment(Product, { id: item.productId }, 'stock', item.quantity);
      }
      await tx.update(Order, { id }, { status });
      order.status = status;
      return { ...present(order), next: NEXT[status] };
    });
  }

  async stats() {
    const [totals] = await this.db.query(
      `SELECT COALESCE(SUM(total) FILTER (WHERE status = 'delivered'), 0)::float AS revenue,
              COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
              COUNT(*) FILTER (WHERE status IN ('confirmed', 'shipped'))::int AS "inProgress",
              COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered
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
  const zone = DELIVERY_ZONES.find(({ id }) => id === order.zone);
  return {
    ...fields,
    zoneName: zone?.name ?? order.zone,
    items: items.map(({ id, name, unitPrice, quantity, productId }) => ({ id, name, unitPrice, quantity, productId })),
  };
}
