import { MigrationInterface, QueryRunner } from 'typeorm';

/** Les articles viennent des fournisseurs : les quantités en stock laissent la place à « disponible » ou « indisponible ». Tout devient disponible. */
export class Availability1799107200000 implements MigrationInterface {
  name = 'Availability1799107200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "products" ADD "available" boolean NOT NULL DEFAULT true');
    await queryRunner.query(`UPDATE "products" SET
      "colors" = (SELECT COALESCE(jsonb_agg((x - 'stock') || '{"available": true}' ORDER BY n), '[]') FROM jsonb_array_elements("colors") WITH ORDINALITY t(x, n)),
      "capacities" = (SELECT COALESCE(jsonb_agg((x - 'stock' - 'stocks') || '{"available": true, "without": []}' ORDER BY n), '[]') FROM jsonb_array_elements("capacities") WITH ORDINALITY t(x, n))`);
    await queryRunner.query('ALTER TABLE "products" DROP CONSTRAINT "stock_positif"');
    await queryRunner.query('ALTER TABLE "products" DROP COLUMN "stock"');
  }

  /** Les anciennes quantités ne sont pas conservées : tout revient à 0, à ressaisir. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "products" ADD "stock" integer NOT NULL DEFAULT 0');
    await queryRunner.query('ALTER TABLE "products" ADD CONSTRAINT "stock_positif" CHECK ("stock" >= 0)');
    await queryRunner.query(`UPDATE "products" SET
      "colors" = (SELECT COALESCE(jsonb_agg((x - 'available') || '{"stock": 0}' ORDER BY n), '[]') FROM jsonb_array_elements("colors") WITH ORDINALITY t(x, n)),
      "capacities" = (SELECT COALESCE(jsonb_agg((x - 'available' - 'without') || '{"stock": 0, "stocks": {}}' ORDER BY n), '[]') FROM jsonb_array_elements("capacities") WITH ORDINALITY t(x, n))`);
    await queryRunner.query('ALTER TABLE "products" DROP COLUMN "available"');
  }
}
