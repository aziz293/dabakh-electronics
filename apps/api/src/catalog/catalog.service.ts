import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import { slugify, withoutAccents } from '../common.js';
import { Category } from '../entities/category.entity.js';
import { Product } from '../entities/product.entity.js';
import type { Condition } from './condition.js';
import { specSheet } from './spec-sheets.js';
import { productSheetPdf } from '../pdf/product-sheet.js';
import { choiceAvailable, syncPrice } from './variants.js';
import type { ProductDto, ProductQueryDto } from './catalog.dto.js';

const SEARCH_TEXT = `lower(translate(concat_ws(' ', p.name, p.brand, c.name, p.description, (SELECT string_agg(x->>'name', ' ') FROM jsonb_array_elements(p.colors || p.capacities) x)), 'àâäçéèêëîïôöùûüÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ', 'aaaceeeeiioouuuaaaceeeeiioouuu'))`;

/** Refuse deux noms ou deux identifiants identiques dans une même liste. */
function distinct(entries: { id?: string; name: string }[], message: string) {
  const ids = entries.flatMap(({ id }) => id ?? []);
  if (new Set(entries.map(({ name }) => withoutAccents(name))).size < entries.length || new Set(ids).size < ids.length) throw new BadRequestException(message);
}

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
    if (query.condition?.length) results.andWhere('p.condition IN (:...conditions)', { conditions: query.condition });
    if (query.min !== undefined) results.andWhere('p.price >= :min', { min: query.min });
    if (query.max !== undefined) results.andWhere('p.price <= :max', { max: query.max });

    const [column, direction] = {
      recent: ['p.createdAt', 'DESC'],
      price_asc: ['p.price', 'ASC'],
      price_desc: ['p.price', 'DESC'],
      name: ['p.name', 'ASC'],
    }[query.sort ?? 'recent'] as [string, 'ASC' | 'DESC'];

    const [[items, total], brands, conditions] = await Promise.all([
      results.orderBy(column, direction).addOrderBy('p.id').skip((page - 1) * limit).take(limit).getManyAndCount(),
      // Les marques proposées ignorent le filtre de marque, pour pouvoir en cocher plusieurs.
      this.scope(query).select('p.brand', 'name').addSelect('COUNT(*)::int', 'count').groupBy('p.brand').orderBy('p.brand').getRawMany<{ name: string; count: number }>(),
      this.scope(query).andWhere('p.condition IS NOT NULL').select('p.condition', 'name').addSelect('COUNT(*)::int', 'count').groupBy('p.condition').getRawMany<{ name: Condition; count: number }>(),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)), brands, conditions };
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
    return { product, sheet: specSheet(product), related };
  }

  async sheetPdf(slug: string) {
    const product = await this.products.findOneBy({ slug, active: true });
    if (!product) throw new NotFoundException('Produit introuvable.');
    return { name: `fiche-${slug}.pdf`, data: await productSheetPdf(product) };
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

  async setAvailable(id: string, available: boolean) {
    const { affected } = await this.products.update({ id }, { available });
    if (!affected) throw new NotFoundException('Produit introuvable.');
    return { id, available };
  }

  async remove(id: string) {
    await this.products.delete({ id });
  }

  private async apply(product: Product, { categoryId, oldPrice, color, colors, capacities, warrantyMonths, ...fields }: ProductDto) {
    if (oldPrice && oldPrice <= fields.price) throw new BadRequestException('L’ancien prix doit être supérieur au prix de vente.');
    const category = await this.categories.findOneBy({ id: categoryId });
    if (!category) throw new BadRequestException('Catégorie inconnue.');
    const categoryChanged = product.category?.id !== category.id;
    Object.assign(product, fields, { oldPrice: oldPrice ?? null, warrantyMonths: warrantyMonths ?? null, category });
    if (color) product.color = color;
    product.colors ??= [];
    product.capacities ??= [];
    if (colors) {
      distinct(colors, 'Deux couleurs portent le même nom.');
      product.colors = colors.map(({ id, ...color }) => ({ ...color, id: id ?? randomUUID() }));
    }
    if (capacities) {
      distinct(capacities, 'Deux capacités portent le même nom.');
      product.capacities = capacities.map(({ id, oldPrice, without, ...capacity }) => {
        if (oldPrice && oldPrice <= capacity.price) throw new BadRequestException(`${capacity.name} : l’ancien prix doit être supérieur au prix de vente.`);
        return { ...capacity, id: id ?? randomUUID(), oldPrice: oldPrice ?? null, without: product.colors.flatMap((color) => (without.includes(color.id) ? color.id : [])) };
      });
    }
    if (!choiceAvailable({ ...product, available: true }, {})) throw new BadRequestException('Aucune version n’est disponible. Laissez-en au moins une, et indiquez plutôt que le produit entier est indisponible.');
    syncPrice(product);
    if (product.colors.length) product.color = product.colors[0].hex;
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
    if (query.available) builder.andWhere('p.available');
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
