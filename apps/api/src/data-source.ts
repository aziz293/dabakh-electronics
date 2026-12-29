import { DataSource, type DataSourceOptions } from 'typeorm';
import { Category } from './entities/category.entity.js';
import { Order, OrderItem } from './entities/order.entity.js';
import { Post } from './entities/post.entity.js';
import { Product } from './entities/product.entity.js';
import { User } from './entities/user.entity.js';
import { env } from './env.js';
import * as migrations from './migrations/index.js';

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: env.databaseUrl,
  entities: [User, Category, Product, Order, OrderItem, Post],
  migrations: Object.values(migrations),
  migrationsRun: true,
};

/** Utilisée par la ligne de commande TypeORM (npm run migration:generate). */
export default new DataSource({ ...dataSourceOptions, migrationsRun: false });
