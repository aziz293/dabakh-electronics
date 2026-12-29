import { MigrationInterface, QueryRunner } from 'typeorm';

/** Ventes saisies dans l'administration : téléphone facultatif et repère « hors site ». */
export class InStoreSales1798675200000 implements MigrationInterface {
  name = 'InStoreSales1798675200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "orders" ADD "inStore" boolean NOT NULL DEFAULT false');
    await queryRunner.query('ALTER TABLE "orders" ALTER COLUMN "phone" DROP NOT NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "orders" SET "phone" = '' WHERE "phone" IS NULL`);
    await queryRunner.query('ALTER TABLE "orders" ALTER COLUMN "phone" SET NOT NULL');
    await queryRunner.query('ALTER TABLE "orders" DROP COLUMN "inStore"');
  }
}
