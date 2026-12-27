import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar', { unique: true }) slug: string;
  @Column('varchar') name: string;
  /** Illustration affichée tant qu'un produit n'a pas de photo. */
  @Column('varchar') illustration: string;
  @Column('int', { default: 0 }) position: number;
}
