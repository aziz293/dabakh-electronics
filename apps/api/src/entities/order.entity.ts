import { Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import type { Condition } from '../catalog/condition.js';
import { Product } from './product.entity.js';
import { User } from './user.entity.js';

export const ORDER_STATUSES = ['pending', 'sold', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar', { unique: true }) number: string;
  @Column('varchar') customerName: string;
  /** Toujours présent pour une commande du site, facultatif pour une vente hors site. */
  @Column('varchar', { nullable: true }) phone: string | null;
  /** Vente saisie dans l'administration, pour un client qui n'a pas commandé sur le site. */
  @Column('boolean', { default: false }) inStore: boolean;
  @Column('text', { nullable: true }) note: string | null;
  @Index() @Column('varchar', { default: 'pending' }) status: OrderStatus;
  /** Hors livraison, convenue sur WhatsApp. */
  @Column('int') total: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @Column('timestamptz', { nullable: true }) soldAt: Date | null;
  @Index() @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' }) user: Relation<User> | null;
  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'] }) items: Relation<OrderItem>[];
}

/** Nom, prix, état et garantie sont figés au moment de l'achat. */
@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar') name: string;
  @Column('int') unitPrice: number;
  @Column('int') quantity: number;
  @Column('varchar', { nullable: true }) condition: Condition | null;
  /** 0 : sans garantie. Vide : non précisée. */
  @Column('int', { nullable: true }) warrantyMonths: number | null;
  @Index() @ManyToOne(() => Order, (order) => order.items, { nullable: false, onDelete: 'CASCADE' }) order: Relation<Order>;
  @Column('uuid', { nullable: true }) productId: string | null;
  /** Couleur et capacité choisies, pour rendre le stock si la commande est annulée. Leurs noms sont déjà dans celui de l'article. */
  @Column('uuid', { nullable: true }) colorId: string | null;
  @Column('uuid', { nullable: true }) capacityId: string | null;
  @ManyToOne(() => Product, { nullable: true, onDelete: 'SET NULL' }) product: Relation<Product> | null;
}
