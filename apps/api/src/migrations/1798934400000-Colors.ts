import { MigrationInterface, QueryRunner } from 'typeorm';

export class Colors1798934400000 implements MigrationInterface {
  name = 'Colors1798934400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "products" ADD "colors" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query('ALTER TABLE "order_items" ADD "colorId" uuid');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "order_items" DROP COLUMN "colorId"');
    await queryRunner.query('ALTER TABLE "products" DROP COLUMN "colors"');
  }
}
