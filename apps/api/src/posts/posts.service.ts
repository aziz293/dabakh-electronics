import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Not, Repository } from 'typeorm';
import { slugify } from '../common.js';
import { Category } from '../entities/category.entity.js';
import { Post } from '../entities/post.entity.js';
import { Product } from '../entities/product.entity.js';
import type { PostDto } from './posts.dto.js';

/** Les listes n'ont pas besoin du texte complet. */
const CARD = { id: true, slug: true, title: true, summary: true, image: true, illustration: true, categorySlug: true, publishedAt: true, updatedAt: true } as const;

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly posts: Repository<Post>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  published() {
    return this.posts.find({ select: CARD, where: { publishedAt: Not(IsNull()) }, order: { publishedAt: 'DESC', title: 'ASC' }, take: 200 });
  }

  async bySlug(slug: string) {
    const post = await this.posts.findOneBy({ slug, publishedAt: Not(IsNull()) });
    if (!post) throw new NotFoundException('Guide introuvable.');
    const products = post.categorySlug
      ? await this.products.find({ where: { active: true, stock: MoreThan(0), category: { slug: post.categorySlug } }, order: { featured: 'DESC', createdAt: 'DESC' }, take: 4 })
      : [];
    return { post, products };
  }

  // --- administration

  listAll() {
    return this.posts.find({ select: CARD, order: { createdAt: 'DESC', title: 'ASC' } });
  }

  async byId(id: string) {
    const post = await this.posts.findOneBy({ id });
    if (!post) throw new NotFoundException('Guide introuvable.');
    return post;
  }

  async create(dto: PostDto) {
    const base = slugify(dto.title) || 'guide';
    let slug = base;
    for (let n = 2; await this.posts.existsBy({ slug }); n++) slug = `${base}-${n}`;
    return this.apply(this.posts.create({ slug, illustration: 'phone', categorySlug: null, publishedAt: null }), dto);
  }

  async update(id: string, dto: PostDto) {
    return this.apply(await this.byId(id), dto);
  }

  async remove(id: string) {
    await this.posts.delete({ id });
  }

  private async apply(post: Post, { title, summary, body, image, categorySlug, published }: PostDto) {
    if (categorySlug && categorySlug !== post.categorySlug) {
      const category = await this.categories.findOneBy({ slug: categorySlug });
      if (!category) throw new BadRequestException('Catégorie inconnue.');
      post.illustration = category.illustration;
    }
    // L'adresse et la date de publication ne changent pas : les liens déjà partagés restent valables.
    Object.assign(post, { title, summary, body, image: image || null, categorySlug: categorySlug || null, publishedAt: published ? (post.publishedAt ?? new Date()) : null });
    return this.posts.save(post);
  }
}
