import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { shop } from '../shop.js';

const ASSETS = join(import.meta.dirname, '../../assets');
const MARGIN = 48;
export const COLORS = { green: '#0A5C46', forest: '#06382A', sun: '#FFB914', ink: '#1E2A26', muted: '#5A6963', line: '#D8E2DD', mist: '#EEF4F1' };

export const money = (amount: number) => `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0F\u00a0CFA`;
export const longDate = (date: Date) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Africa/Dakar' }).format(date);

/** Page A4 aux couleurs de la boutique, avec logo, pied de page et saut de page automatique. */
export class Sheet {
  readonly doc: PDFKit.PDFDocument;
  readonly left = MARGIN;
  readonly width: number;
  y = 0;
  private readonly bottom: number;
  private readonly chunks: Buffer[] = [];
  private readonly done: Promise<Buffer>;

  constructor(title: string) {
    this.doc = new PDFDocument({ size: 'A4', margin: 0, bufferPages: true, lang: 'fr-SN', info: { Title: title, Author: shop.name } });
    this.doc.registerFont('titre', join(ASSETS, 'outfit-600.ttf')).registerFont('texte', join(ASSETS, 'hanken-400.ttf'));
    this.width = this.doc.page.width - 2 * MARGIN;
    this.bottom = this.doc.page.height - 86;
    this.done = new Promise((resolve, reject) => {
      this.doc.on('data', (chunk: Buffer) => this.chunks.push(chunk)).on('end', () => resolve(Buffer.concat(this.chunks))).on('error', reject);
    });
    this.header();
  }

  private header() {
    const { doc } = this;
    doc.rect(0, 0, doc.page.width, 92).fill(COLORS.forest);
    doc.save().translate(MARGIN - 20, 5.5).scale(0.066).lineCap('round');
    doc.path('M464 565.5A179.5 179.5 0 1 0 661 565.5M751 327V872').lineWidth(93).stroke('#fff');
    doc.path('M562.5 495.5V658').lineWidth(81).stroke(COLORS.sun).restore();
    doc.font('titre').fontSize(21).fillColor('#fff').text('Dabakh', MARGIN + 42, 26, { lineBreak: false, characterSpacing: -0.6 });
    doc.fontSize(9.5).fillColor('#FFCF4B').text('Electronics', MARGIN + 42, 52, { lineBreak: false, characterSpacing: 1.2 });
    doc.font('texte').fontSize(9).fillColor('#fff').text(`${shop.phone}\n${shop.address}`, MARGIN + 200, 31, { width: this.width - 200, align: 'right', lineGap: 3 });
    this.y = 126;
  }

  /** Garde un bloc de cette hauteur sur une seule page. */
  room(height: number) {
    if (this.y + height <= this.bottom) return;
    this.doc.addPage();
    this.y = 56;
  }

  text(value: string, { x = this.left, width = this.width, size = 10.5, font = 'texte', color = COLORS.ink, align = 'left', gap = 2 }: { x?: number; width?: number; size?: number; font?: 'titre' | 'texte'; color?: string; align?: 'left' | 'right'; gap?: number } = {}) {
    this.doc.font(font).fontSize(size);
    const height = this.doc.heightOfString(value, { width, lineGap: gap });
    this.doc.fillColor(color).text(value, x, this.y, { width, align, lineGap: gap });
    return height;
  }

  line(color = COLORS.line) {
    this.doc.moveTo(this.left, this.y).lineTo(this.left + this.width, this.y).lineWidth(0.8).stroke(color);
  }

  finish(note: string) {
    const { count } = this.doc.bufferedPageRange();
    for (let page = 0; page < count; page++) {
      this.doc.switchToPage(page);
      const y = this.doc.page.height - 52;
      this.doc.font('texte').fontSize(8.5).fillColor(COLORS.muted).text(note, this.left, y, { width: this.width - 60, lineGap: 1 });
      if (count > 1) this.doc.text(`${page + 1} / ${count}`, this.left, y, { width: this.width, align: 'right' });
    }
    this.doc.end();
    return this.done;
  }
}
