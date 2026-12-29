import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashPassword } from '../auth/password.js';
import { slugify } from '../common.js';
import { Category } from '../entities/category.entity.js';
import { Product } from '../entities/product.entity.js';
import { User } from '../entities/user.entity.js';
import { env } from '../env.js';
import { CATEGORIES, PRODUCTS } from './demo-data.js';
import { DEMO_SPECS } from './demo-specs.js';

/** Prépare une base neuve : compte administrateur, catégories et, si demandé, produits de démonstration. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Initialisation');

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  async onApplicationBootstrap() {
    if (!(await this.users.existsBy({ role: 'admin' }))) {
      await this.users.save(
        this.users.create({ name: 'Administrateur', email: env.adminEmail, passwordHash: await hashPassword(env.adminPassword), role: 'admin' }),
      );
      this.logger.log(`Compte administrateur créé : ${env.adminEmail}`);
    }

    if (await this.categories.count()) return;
    const categories = await this.categories.save(CATEGORIES.map((category, position) => this.categories.create({ ...category, position })));
    if (!env.seedDemo) return;

    const now = Date.now();
    await this.products.save(
      PRODUCTS.map(({ category, ...product }, index) =>
        this.products.create({
          ...product,
          slug: slugify(product.name),
          condition: 'new',
          specs: Object.entries(DEMO_SPECS[slugify(product.name)] ?? {}).map(([label, value]) => ({ label, value })),
          category: categories.find(({ slug }) => slug === category),
          createdAt: new Date(now - index * 60_000),
        }),
      ),
    );
    this.logger.log(`${PRODUCTS.length} produits de démonstration ajoutés`);
  }
}
