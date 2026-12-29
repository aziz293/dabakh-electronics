import { MigrationInterface, QueryRunner } from 'typeorm';
import { slugify } from '../common.js';
import { GUIDES } from '../seed/guides.js';

export class Posts1798761600000 implements MigrationInterface {
  name = 'Posts1798761600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "posts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "slug" character varying NOT NULL,
        "title" character varying NOT NULL,
        "summary" character varying NOT NULL,
        "body" text NOT NULL,
        "image" character varying,
        "illustration" character varying NOT NULL,
        "categorySlug" character varying,
        "publishedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_posts_slug" UNIQUE ("slug"),
        CONSTRAINT "PK_posts" PRIMARY KEY ("id")
      )
    `);
    // Premiers guides, en brouillon : ils n'apparaissent sur le site qu'une fois relus et publiés.
    for (const { title, summary, body, illustration, categorySlug } of GUIDES) {
      await queryRunner.query('INSERT INTO "posts" ("slug", "title", "summary", "body", "illustration", "categorySlug") VALUES ($1, $2, $3, $4, $5, $6)', [slugify(title), title, summary, body.trim(), illustration, categorySlug]);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "posts"');
  }
}
