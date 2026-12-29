import { MigrationInterface, QueryRunner } from 'typeorm';

/** Paiement et livraison se règlent sur WhatsApp : la commande ne garde que le client, les articles et le total. */
export class WhatsappOrders1798502400000 implements MigrationInterface {
  name = 'WhatsappOrders1798502400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // L'adresse des anciennes commandes est conservée dans la note.
    await queryRunner.query(`UPDATE "orders" SET "note" = concat_ws(E'\\n', NULLIF("note", ''), 'Adresse : ' || "address"), "total" = "subtotal"`);
    await queryRunner.query(`UPDATE "orders" SET "status" = CASE "status" WHEN 'delivered' THEN 'sold' WHEN 'cancelled' THEN 'cancelled' ELSE 'pending' END`);
    await queryRunner.query('ALTER TABLE "orders" DROP COLUMN "zone", DROP COLUMN "address", DROP COLUMN "paymentMethod", DROP COLUMN "paidAt", DROP COLUMN "subtotal", DROP COLUMN "deliveryFee"');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "orders" ADD "zone" character varying NOT NULL DEFAULT 'dakar', ADD "address" character varying NOT NULL DEFAULT '', ADD "paymentMethod" character varying NOT NULL DEFAULT 'wave', ADD "paidAt" TIMESTAMP WITH TIME ZONE, ADD "subtotal" integer NOT NULL DEFAULT 0, ADD "deliveryFee" integer NOT NULL DEFAULT 0`);
    await queryRunner.query(`UPDATE "orders" SET "subtotal" = "total", "status" = CASE "status" WHEN 'sold' THEN 'delivered' ELSE "status" END`);
    await queryRunner.query('ALTER TABLE "orders" ALTER "zone" DROP DEFAULT, ALTER "address" DROP DEFAULT, ALTER "paymentMethod" DROP DEFAULT, ALTER "subtotal" DROP DEFAULT, ALTER "deliveryFee" DROP DEFAULT');
  }
}
