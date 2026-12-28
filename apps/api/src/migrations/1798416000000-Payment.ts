import { MigrationInterface, QueryRunner } from 'typeorm';

/** Paiement avant la livraison, ou sur place avec retrait. */
export class Payment1798416000000 implements MigrationInterface {
  name = 'Payment1798416000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "orders" ADD "paidAt" TIMESTAMP WITH TIME ZONE');
    await queryRunner.query(`UPDATE "orders" SET "paidAt" = "createdAt" WHERE "status" = 'delivered'`);
    await queryRunner.query(`UPDATE "orders" SET "paymentMethod" = 'on_site' WHERE "paymentMethod" = 'cash'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "orders" SET "paymentMethod" = 'cash' WHERE "paymentMethod" = 'on_site'`);
    await queryRunner.query('ALTER TABLE "orders" DROP COLUMN "paidAt"');
  }
}
