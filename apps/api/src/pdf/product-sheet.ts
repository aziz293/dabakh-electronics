import { join } from 'node:path';
import { specSheet } from '../catalog/spec-sheets.js';
import type { Product } from '../entities/product.entity.js';
import { env } from '../env.js';
import { COLORS, longDate, money, Sheet } from './document.js';

export function productSheetPdf(product: Product) {
  const sheet = new Sheet(`Fiche technique ${product.name}`);
  const { doc, left, width } = sheet;
  // PDF ne sait pas afficher le WebP : on prend la première photo JPG ou PNG.
  const photo = [...product.images, ...product.colors.flatMap(({ images }) => images)].find((image) => /\.(jpg|png)$/.test(image));
  const top = sheet.y;
  let textWidth = width;
  if (photo) {
    try {
      doc.image(join(env.uploadDir, photo.split('/').pop()!), left + width - 150, top, { fit: [150, 150], align: 'center', valign: 'center' });
      textWidth = width - 175;
    } catch {
      // Photo illisible ou supprimée : la fiche reste utile sans elle.
    }
  }
  sheet.y += sheet.text(`Fiche technique, ${product.brand}`, { width: textWidth, color: COLORS.muted }) + 3;
  sheet.y += sheet.text(product.name, { width: textWidth, size: 25, font: 'titre', color: COLORS.green, gap: 0 }) + 8;
  sheet.y += sheet.text((new Set(product.capacities.map(({ price }) => price)).size > 1 ? 'Dès ' : '') + money(product.price), { width: textWidth, size: 15, font: 'titre' }) + 8;
  sheet.y += sheet.text(product.description, { width: textWidth, gap: 3 }) + 20;
  if (textWidth < width) sheet.y = Math.max(sheet.y, top + 170);

  for (const { title, specs } of specSheet(product)) {
    sheet.room(62);
    sheet.y += sheet.text(title, { size: 13, font: 'titre', color: COLORS.green }) + 5;
    sheet.line(COLORS.green);
    sheet.y += 6;
    for (const { label, value } of specs) {
      sheet.room(34);
      const heights = [sheet.text(label, { width: 160, color: COLORS.muted }), sheet.text(value, { x: left + 175, width: width - 175 })];
      sheet.y += Math.max(...heights) + 4;
      sheet.line();
      sheet.y += 6;
    }
    sheet.y += 10;
  }
  return sheet.finish(`Prix et caractéristiques indicatifs au ${longDate(new Date())}. Vérifiez la disponibilité avec nous avant de vous déplacer.`);
}
