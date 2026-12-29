import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Article de la rubrique « Guides ». */
@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar', { unique: true }) slug: string;
  @Column('varchar') title: string;
  @Column('varchar') summary: string;
  /** Texte en Markdown : sous-titres, listes, gras et liens. */
  @Column('text') body: string;
  @Column('varchar', { nullable: true }) image: string | null;
  /** Illustration affichée tant qu'il n'y a pas de photo. */
  @Column('varchar') illustration: string;
  /** Rayon dont les produits sont proposés à la fin de l'article. */
  @Column('varchar', { nullable: true }) categorySlug: string | null;
  /** Vide pour un brouillon. */
  @Column('timestamptz', { nullable: true }) publishedAt: Date | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt: Date;
}
