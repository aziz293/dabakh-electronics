import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type Role = 'client' | 'admin';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column('varchar') name: string;
  @Column('varchar', { unique: true }) email: string;
  @Column('varchar', { nullable: true }) phone: string | null;
  @Column('varchar', { select: false }) passwordHash: string;
  @Column('varchar', { default: 'client' }) role: Role;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
}
