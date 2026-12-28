import { Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Product } from './product.entity.js';
import { User } from './user.entity.js';

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const PAYMENT_METHODS = ['on_site', 'wave', 'orange_money'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar', { unique: true }) number: string;
  @Column('varchar') customerName: string;
  @Column('varchar') phone: string;
  @Column('varchar') zone: string;
  @Column('varchar') address: string;
  @Column('text', { nullable: true }) note: string | null;
  @Column('varchar') paymentMethod: PaymentMethod;
  @Index() @Column('varchar', { default: 'pending' }) status: OrderStatus;
  @Column('timestamptz', { nullable: true }) paidAt: Date | null;
  @Column('int') subtotal: number;
  @Column('int') deliveryFee: number;
  @Column('int') total: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @Index() @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' }) user: Relation<User> | null;
  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'] }) items: Relation<OrderItem>[];
}

/** Nom et prix sont figés au moment de l'achat. */
@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar') name: string;
  @Column('int') unitPrice: number;
  @Column('int') quantity: number;
  @Index() @ManyToOne(() => Order, (order) => order.items, { nullable: false, onDelete: 'CASCADE' }) order: Relation<Order>;
  @Column('uuid', { nullable: true }) productId: string | null;
  @ManyToOne(() => Product, { nullable: true, onDelete: 'SET NULL' }) product: Relation<Product> | null;
}
