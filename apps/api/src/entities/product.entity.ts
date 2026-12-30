import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import type { Condition } from '../catalog/condition.js';
import { Category } from './category.entity.js';

export interface Spec {
  label: string;
  value: string;
}

/** Couleur au choix du client, avec ses propres photos. */
export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  available: boolean;
  images: string[];
}

/** Capacité au choix du client, avec son propre prix. */
export interface ProductCapacity {
  id: string;
  name: string;
  price: number;
  oldPrice: number | null;
  available: boolean;
  /** Couleurs (identifiants) qui n'existent pas ou plus dans cette capacité. */
  without: string[];
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar', { unique: true }) slug: string;
  @Column('varchar') name: string;
  @Index() @Column('varchar') brand: string;
  @Column('text') description: string;
  /** Prix en francs CFA, toujours entiers. */
  @Column('int') price: number;
  @Column('int', { nullable: true }) oldPrice: number | null;
  /** Les articles sont pris chez les fournisseurs : pas de quantité, seulement disponible ou non. */
  @Column('boolean', { default: true }) available: boolean;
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
