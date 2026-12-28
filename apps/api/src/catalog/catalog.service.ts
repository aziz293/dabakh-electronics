import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import { slugify, withoutAccents } from '../common.js';
import { Category } from '../entities/category.entity.js';
import { OrderItem } from '../entities/order.entity.js';
import { Product } from '../entities/product.entity.js';
import type { ProductDto, ProductQueryDto } from './catalog.dto.js';

const SEARCH_TEXT = `lower(translate(concat_ws(' ', p.name, p.brand, c.name, p.description), 'àâäçéèêëîïôöùûüÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ', 'aaaceeeeiioouuuaaaceeeeiioouuu'))`;

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  async listCategories() {
    const { entities, raw } = await this.categories
      .createQueryBuilder('c')
      .addSelect((sub) => sub.select('COUNT(*)::int').from(Product, 'p').where('p."categoryId" = c.id AND p.active'), 'count')
      .orderBy('c.position')
      .getRawAndEntities<{ count: number }>();
    return entities.map((category, index) => ({ ...category, count: raw[index].count }));
  }

  async search(query: ProductQueryDto) {
    const limit = query.limit ?? 12;
    const page = query.page ?? 1;

    const results = this.scope(query);
    if (query.brand?.length) results.andWhere('p.brand IN (:...brands)', { brands: query.brand });
    if (query.min !== undefined) results.andWhere('p.price >= :min', { min: query.min });
    if (query.max !== undefined) results.andWhere('p.price <= :max', { max: query.max });

    const [column, direction] = {
      recent: ['p.createdAt', 'DESC'],
      price_asc: ['p.price', 'ASC'],
      price_desc: ['p.price', 'DESC'],
      name: ['p.name', 'ASC'],
    }[query.sort ?? 'recent'] as [string, 'ASC' | 'DESC'];

    const [[items, total], brands] = await Promise.all([
      results.orderBy(column, direction).addOrderBy('p.id').skip((page - 1) * limit).take(limit).getManyAndCount(),
      // Les marques proposées ignorent le filtre de marque, pour pouvoir en cocher plusieurs.
      this.scope(query).select('p.brand', 'name').addSelect('COUNT(*)::int', 'count').groupBy('p.brand').orderBy('p.brand').getRawMany<{ name: string; count: number }>(),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)), brands };
  }

  /** Produits en stock les plus vendus sur 90 jours (commandes payées), complétés par la sélection de l'accueil. */
  async best(limit = 6) {
    const { entities, raw } = await this.products
      .createQueryBuilder('p')
      .innerJoinAndSelect('p.category', 'c')
      .leftJoin(
        (sub) =>
          sub
            .select('i."productId"', 'id')
            .addSelect('SUM(i.quantity)', 'sold')
            .from(OrderItem, 'i')
            .innerJoin('i.order', 'o')
            .where(`o."paidAt" IS NOT NULL AND o.status <> 'cancelled' AND o."createdAt" > now() - interval '90 days'`)
            .groupBy('i."productId"'),
        's',
        's.id = p.id',
      )
      .addSelect('COALESCE(s.sold, 0)::int', 'sold')
      .where('p.active AND p.stock > 0 AND (p.featured OR s.sold > 0)')
      .orderBy('sold', 'DESC')
      .addOrderBy('p.createdAt', 'DESC')
      .limit(limit)
      .getRawAndEntities<{ sold: number }>();
    return entities.map((product, i) => ({ ...product, best: raw[i].sold > 0 }));
  }

  byIds(ids: string[]) {
    return ids.length ? this.products.findBy({ id: In(ids), active: true }) : Promise.resolve([]);
  }

  async bySlug(slug: string) {
    const product = await this.products.findOneBy({ slug, active: true });
    if (!product) throw new NotFoundException('Produit introuvable.');
    const related = await this.products
      .createQueryBuilder('p')
      .innerJoinAndSelect('p.category', 'c')
      .where('p.active AND c.id = :category AND p.id <> :id', { category: product.category.id, id: product.id })
      .orderBy('ABS(p.price - :price)')
      .setParameter('price', product.price)
      .limit(4)
      .getMany();
    return { product, related };
  }

  // --- administration

  listAll() {
    return this.products.find({ order: { createdAt: 'DESC', name: 'ASC' } });
  }

  async byId(id: string) {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException('Produit introuvable.');
    return product;
  }

  async create(dto: ProductDto) {
    const product = this.products.create({ slug: await this.freeSlug(dto.name) });
    return this.apply(product, dto);
  }

  async update(id: string, dto: ProductDto) {
    return this.apply(await this.byId(id), dto);
  }

  async remove(id: string) {
    await this.products.delete({ id });
  }

  private async apply(product: Product, { categoryId, oldPrice, color, ...fields }: ProductDto) {
    if (oldPrice && oldPrice <= fields.price) throw new BadRequestException('L’ancien prix doit être supérieur au prix de vente.');
    const category = await this.categories.findOneBy({ id: categoryId });
    if (!category) throw new BadRequestException('Catégorie inconnue.');
    const categoryChanged = product.category?.id !== category.id;
    Object.assign(product, fields, { oldPrice: oldPrice ?? null, category });
    if (color) product.color = color;
    if (categoryChanged) product.illustration = category.illustration;
    return this.products.save(product);
  }

  private async freeSlug(name: string) {
    const base = slugify(name) || 'produit';
    let slug = base;
    for (let n = 2; await this.products.existsBy({ slug }); n++) slug = `${base}-${n}`;
    return slug;
  }

  private scope(query: ProductQueryDto): SelectQueryBuilder<Product> {
    const builder = this.products.createQueryBuilder('p').innerJoinAndSelect('p.category', 'c').where('p.active');
    if (query.category) builder.andWhere('c.slug = :category', { category: query.category });
    if (query.promo) builder.andWhere('p."oldPrice" IS NOT NULL');
    if (query.stock) builder.andWhere('p.stock > 0');
    if (query.featured) builder.andWhere('p.featured');
    // Chaque mot doit se trouver dans le nom, la marque, la catégorie ou la description, avec ou sans accents.
    (query.q ?? '').split(/\s+/).filter(Boolean).slice(0, 8).forEach((word, i) => {
      builder.andWhere(`${SEARCH_TEXT} LIKE :w${i}`, {
        [`w${i}`]: `%${withoutAccents(word).replace(/[\\%_]/g, '\\$&')}%`,
      });
    });
    return builder;
  }
}
