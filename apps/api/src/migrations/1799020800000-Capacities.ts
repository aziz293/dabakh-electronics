import { MigrationInterface, QueryRunner } from 'typeorm';

export class Capacities1799020800000 implements MigrationInterface {
  name = 'Capacities1799020800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "products" ADD "capacities" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query('ALTER TABLE "order_items" ADD "capacityId" uuid');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "order_items" DROP COLUMN "capacityId"');
    await queryRunner.query('ALTER TABLE "products" DROP COLUMN "capacities"');
  }
}
