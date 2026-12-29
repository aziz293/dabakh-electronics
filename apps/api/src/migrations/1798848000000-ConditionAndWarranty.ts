import { MigrationInterface, QueryRunner } from 'typeorm';

/** Les produits existants restent « à préciser » : le site ne doit pas annoncer « neuf » à votre place. */
export class ConditionAndWarranty1798848000000 implements MigrationInterface {
  name = 'ConditionAndWarranty1798848000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['products', 'order_items']) {
      await queryRunner.query(`ALTER TABLE "${table}" ADD "condition" character varying, ADD "warrantyMonths" integer`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['products', 'order_items']) {
      await queryRunner.query(`ALTER TABLE "${table}" DROP COLUMN "condition", DROP COLUMN "warrantyMonths"`);
    }
  }
}
