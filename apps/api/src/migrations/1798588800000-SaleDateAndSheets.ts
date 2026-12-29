import { MigrationInterface, QueryRunner } from 'typeorm';
import { DEMO_SPECS } from '../seed/demo-specs.js';

/** Empreinte des anciennes fiches de démonstration : une fiche que vous avez modifiée n'est jamais remplacée. */
const ORIGINALS: Record<string, string> = {
  'airpods-pro-2-usb-c': 'a5950c154fd04b3ec369984a645af78c',
  'apple-watch-se-44-mm': '7dcf3d7042a9a7bf1d1c6cc23defe1e6',
  'batterie-externe-20-000-mah': '03082add2171c674278de51dab95c3f8',
  'chargeur-rapide-usb-c-65-w': '5dedba55564a00751a38805752a3ba0d',
  'clavier-sans-fil-k380-azerty': '2df9ad485911bd32109a77dc6c1b8352',
  'dell-pro-tower-core-i5': 'b90cd0f8250c850993f7a51db7072805',
  'galaxy-a16-128-go': '213100b4f47acf407437f877ad54f7e0',
  'galaxy-s25-256-go': 'a2782bfdd60d406ee761f0844453cc97',
  'galaxy-tab-a9-64-go': '5fe2c18d7a2ccc160c537ffc470cfa2f',
  'galaxy-watch7-40-mm': '15794c20813e2cd7473727c4f391ff99',
  'hp-15-core-i5-512-go': '4e98b1d97cbf64cb261477de994b3f30',
  'infinix-smart-9-64-go': '72cfa888799f7d11f65d03d29104d11f',
  'ipad-11-pouces-a16-128-go': '46f8070fb87e1333c390f506f1f13a82',
  'iphone-16-128-go': 'e1ab97138358b7daca634162d570bdd9',
  'jbl-flip-6': 'a8ed9f9fd621a4135fdffaf82a14878d',
  'lenovo-ideapad-slim-3-ryzen-5': 'a49124f32710e43e5dae7bcde0787fa9',
  'macbook-air-13-m4-256-go': '5b2b05b952618557404d57dce973289a',
  'playstation-5-slim': '08c9dd1e0ad52d675e61bf3dc85c381e',
  'redmi-note-14-256-go': 'dcd9a00ed642b2cb695e9f350fb44a23',
  'sony-wh-1000xm5': '49947280088871f533adfba89d60b067',
  'souris-sans-fil-mx-master-3s': '833cf6e755747d054ac28dd8cdf6dfc7',
  'tecno-camon-40-256-go': '70fa38a8fb1ac4a5376fd30df74f8a30',
  'tv-lg-uhd-4k-55-pouces': 'fa1d9a285779bdbd747a32cce6cded3d',
};

export class SaleDateAndSheets1798588800000 implements MigrationInterface {
  name = 'SaleDateAndSheets1798588800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "orders" ADD "soldAt" TIMESTAMP WITH TIME ZONE');
    await queryRunner.query(`UPDATE "orders" SET "soldAt" = "createdAt" WHERE "status" = 'sold'`);
    for (const [slug, hash] of Object.entries(ORIGINALS)) {
      const specs = Object.entries(DEMO_SPECS[slug] ?? {}).map(([label, value]) => ({ label, value }));
      if (specs.length) await queryRunner.query('UPDATE "products" SET "specs" = $1::jsonb WHERE "slug" = $2 AND md5("specs"::text) = $3', [JSON.stringify(specs), slug, hash]);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "orders" DROP COLUMN "soldAt"');
  }
}
