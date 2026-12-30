import { Check, Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import type { Condition } from '../catalog/condition.js';
import { Category } from './category.entity.js';

export interface Spec {
  label: string;
  value: string;
}

/** Couleur au choix du client, avec son propre stock et ses propres photos. */
export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  stock: number;
  images: string[];
}

/** Capacité au choix du client, avec son propre prix. */
export interface ProductCapacity {
  id: string;
  name: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  /** Stock par couleur (identifiant → unités), vide si le produit n'a pas de couleurs. */
  stocks: Record<string, number>;
}

@Entity('products')
@Check('stock_positif', '"stock" >= 0')
export class Product {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar', { unique: true }) slug: string;
  @Column('varchar') name: string;
  @Index() @Column('varchar') brand: string;
  @Column('text') description: string;
  /** Prix en francs CFA, toujours entiers. */
  @Column('int') price: number;
  @Column('int', { nullable: true }) oldPrice: number | null;
  /** Avec des couleurs ou des capacités, toujours égal à la somme de leurs stocks (voir catalog/variants.ts). */
  @Column('int', { default: 0 }) stock: number;
  @Column('jsonb', { default: [] }) colors: ProductColor[];
  @Column('jsonb', { default: [] }) capacities: ProductCapacity[];
  @Column('varchar', { nullable: true }) condition: Condition | null;
  /** 0 : sans garantie. Vide : non précisée. */
  @Column('int', { nullable: true }) warrantyMonths: number | null;
  @Column('jsonb', { default: [] }) specs: Spec[];
  @Column('jsonb', { default: [] }) images: string[];
  @Column('varchar') illustration: string;
  @Column('varchar', { default: '#0A5C46' }) color: string;
  @Column('boolean', { default: false }) featured: boolean;
  @Column('boolean', { default: true }) active: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @Index() @ManyToOne(() => Category, { eager: true, nullable: false, onDelete: 'RESTRICT' })
  category: Relation<Category>;
}
