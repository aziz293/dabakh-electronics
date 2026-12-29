import { conditionLabel, warrantyEnd, warrantyLabel } from '../catalog/condition.js';
import type { Order } from '../entities/order.entity.js';
import { shop } from '../shop.js';
import { COLORS, longDate, money, Sheet } from './document.js';

/** Reçu d'une commande vendue. Les montants sont ceux enregistrés au moment de la commande. */
export function receiptPdf(order: Order) {
  const sheet = new Sheet(`Reçu ${order.number}`);
  const { left, width } = sheet;
  const half = width / 2;

  sheet.y += sheet.text('Reçu de vente', { size: 26, font: 'titre', color: COLORS.green }) + 14;
  const top = sheet.y;
  sheet.y += sheet.text('Client', { color: COLORS.muted, size: 9.5 }) + 2;
  sheet.y += sheet.text(order.customerName, { width: half - 20, font: 'titre', size: 12 });
  if (order.phone) sheet.y += sheet.text(order.phone, { width: half - 20 });
  const after = sheet.y;
  sheet.y = top;
  for (const [label, value] of [['Numéro', order.number], ['Date de vente', longDate(order.soldAt ?? order.createdAt)]]) {
    sheet.text(label, { x: left + half, width: half, color: COLORS.muted });
    sheet.y += sheet.text(value, { x: left + half, width: half, align: 'right' }) + 4;
  }
  sheet.y = Math.max(after, sheet.y) + 22;

  const columns = { name: width - 250, quantity: 40, unit: 100, total: 110 };
  const cells = (values: string[], style: { size?: number; color?: string }) => {
    let x = left;
    const heights = Object.values(columns).map((size, i) => {
      const height = sheet.text(values[i], { ...style, x, width: size - (i ? 0 : 12), align: i ? 'right' : 'left' });
      x += size;
      return height;
    });
    return Math.max(...heights);
  };
  sheet.y += cells(['Article', 'Qté', 'Prix unitaire', 'Montant'], { color: COLORS.muted, size: 9.5 }) + 7;
  sheet.line(COLORS.green);
  sheet.y += 9;
  for (const item of order.items) {
    sheet.room(62);
    sheet.y += cells([item.name, String(item.quantity), money(item.unitPrice), money(item.unitPrice * item.quantity)], {}) + 8;
    const terms = [conditionLabel(item), item.warrantyMonths ? `garantie ${item.warrantyMonths} mois, jusqu’au ${longDate(warrantyEnd(order.soldAt ?? order.createdAt, item.warrantyMonths))}` : warrantyLabel(item)?.toLowerCase()].filter(Boolean).join(', ');
    if (terms) {
      sheet.y -= 5;
      sheet.y += sheet.text(terms.charAt(0).toUpperCase() + terms.slice(1), { size: 9.5, color: COLORS.muted }) + 8;
    }
    sheet.line();
    sheet.y += 9;
  }

  sheet.room(90);
  sheet.doc.roundedRect(left + half - 30, sheet.y + 4, half + 30, 46, 10).fill(COLORS.mist);
  sheet.y += 21;
  sheet.text('Total des articles', { x: left + half - 14, width: 140 });
  sheet.y -= 4;
  sheet.text(money(order.total), { x: left + half, width: half - 16, align: 'right', font: 'titre', size: 16, color: COLORS.green });
  sheet.y += 45;
  sheet.text(order.inStore ? 'Merci de votre confiance.' : 'Frais de livraison non compris. Merci de votre confiance.', { color: COLORS.muted });

  const company = [shop.ninea && `NINEA ${shop.ninea}`, shop.rccm && `RCCM ${shop.rccm}`].filter(Boolean).join(', ');
  return sheet.finish([shop.name, company, 'Conservez ce reçu : il prouve votre achat.'].filter(Boolean).join('. ').replace(/\.\.$/, '.'));
}
