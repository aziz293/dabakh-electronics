'use client';

import { CircleCheck, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import { money } from '@/lib/format';
import type { Order, Product } from '@/lib/types';
import type { ChoiceIds } from '@/lib/variants';
import { receiptLink } from '@/lib/whatsapp';
import { Field, FormError } from '../field';
import { TermsFields, termsBody } from './terms-fields';

type Item = Pick<Product, 'id' | 'name' | 'price' | 'stock' | 'condition' | 'warrantyMonths'> & ChoiceIds;
interface Line { key: number; name: string; price: string; quantity: string; condition: string; months: string }

const emptyLine = (key: number): Line => ({ key, name: '', price: '', quantity: '1', condition: '', months: '' });

export function SaleForm({ products, today }: { products: Item[]; today: string }) {
  const router = useRouter();
  const [lines, setLines] = useState([emptyLine(0)]);
  const [takeStock, setTakeStock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sale, setSale] = useState<Order | null>(null);

  /** Article du catalogue choisi, même suivi d'une précision : « iPhone 16 128 Go, IMEI 35… ». */
  const find = (text: string) => {
    const typed = text.trim().toLowerCase();
    return products
      .filter(({ name }) => typed === name.toLowerCase() || typed.startsWith(`${name.toLowerCase()},`))
      .toSorted((a, b) => b.name.length - a.name.length)[0];
  };

  const change = (key: number, values: Partial<Line>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...values } : line)));

  function rename(line: Line, name: string) {
    const product = find(name);
    change(line.key, { name, ...(product && product !== find(line.name) && { price: String(product.price), condition: product.condition ?? '', months: String(product.warrantyMonths ?? '') }) });
  }

  const total = lines.reduce((sum, { price, quantity }) => sum + (Number(price) || 0) * (Number(quantity) || 0), 0);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      setSale(await request<Order>('/admin/sales', {
        method: 'POST',
        body: {
          customerName: text('customerName'), phone: text('phone') || undefined, soldOn: text('soldOn'), note: text('note') || undefined,
          items: lines.map(({ name, price, quantity, condition, months }) => ({ ...termsBody(condition, months), name, unitPrice: Number(price), quantity: Number(quantity), ...(takeStock && { productId: find(name)?.id, colorId: find(name)?.colorId, capacityId: find(name)?.capacityId }) })),
        },
      }));
      window.scrollTo({ top: 0 });
      router.refresh();
    } catch (cause) { setError((cause as Error).message); }
    setBusy(false);
  }

  if (sale) {
    return (
      <section role="status" className="max-w-2xl rounded-2xl bg-mist p-6 sm:p-8">
        <CircleCheck className="size-9 text-green" aria-hidden />
        <h2 className="mt-3 text-2xl">Vente enregistrée</h2>
        <p className="mt-1">Reçu {sale.number} pour {sale.customerName}, {money(sale.total)}.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`/api/receipts/${sale.id}`} target="_blank" className="btn-green">Ouvrir le reçu PDF</a>
          {sale.phone && <a href={receiptLink(sale)} target="_blank" rel="noopener noreferrer" className="btn-line">Envoyer sur WhatsApp</a>}
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6">
          <button type="button" onClick={() => { setSale(null); setLines([emptyLine(0)]); setTakeStock(true); }} className="link min-h-11">Saisir une autre vente</button>
          <Link href="/admin/commandes" className="link inline-flex min-h-11 items-center">Voir les commandes</Link>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-10">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-display text-xl font-semibold">Client</legend>
        <Field label="Nom du client" name="customerName" required minLength={2} maxLength={80} autoComplete="off" />
        <Field label="Téléphone (facultatif)" name="phone" type="tel" autoComplete="off" hint="Pour lui envoyer le reçu sur WhatsApp." />
        <Field label="Date de vente" name="soldOn" type="date" required defaultValue={today} min="2000-01-01" max={today} />
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-display text-xl font-semibold">Articles</legend>
        <p className="mb-4 text-muted">Choisissez un article du catalogue ou écrivez-en un autre. Pour ajouter un numéro IMEI ou de série, écrivez-le après une virgule : « iPhone 16 128 Go, IMEI 35… ».</p>
        <datalist id="catalogue">{products.map(({ name }) => <option key={name} value={name} />)}</datalist>
        <ul className="space-y-4">
          {lines.map((line, i) => {
            const product = find(line.name);
            return (
              <li key={line.key} className="rounded-2xl border border-line p-4">
                <div className="grid grid-cols-[5.5rem_1fr_auto] items-end gap-3 sm:grid-cols-[1fr_5.5rem_10rem_auto]">
                  <Field label="Article" className="col-span-full sm:col-span-1" list="catalogue" value={line.name} onChange={(event) => rename(line, event.target.value)} required minLength={2} maxLength={200} autoComplete="off" />
                  <Field label="Quantité" type="number" min={1} max={999} step={1} value={line.quantity} onChange={(event) => change(line.key, { quantity: event.target.value })} required />
                  <Field label="Prix unitaire (F)" type="number" min={0} max={100000000} step={1} value={line.price} onChange={(event) => change(line.key, { price: event.target.value })} required />
                  <button type="button" disabled={lines.length === 1} onClick={() => setLines(lines.filter(({ key }) => key !== line.key))} aria-label={`Retirer l’article ${i + 1}`} className="grid size-12 place-items-center rounded-full text-muted hover:bg-mist hover:text-alert disabled:invisible"><X className="size-5" /></button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3"><TermsFields condition={line.condition} months={line.months} onChange={(values) => change(line.key, values)} /></div>
                {line.name.trim() && <p className="mt-2 text-sm text-muted">{product ? `Au catalogue, ${product.stock} en stock` : 'Hors catalogue, sans effet sur le stock'}</p>}
              </li>
            );
          })}
        </ul>
        <button type="button" disabled={lines.length >= 50} onClick={() => setLines([...lines, emptyLine(Math.max(...lines.map(({ key }) => key)) + 1)])} className="btn-line mt-4"><Plus className="size-4" aria-hidden />Ajouter un article</button>
        <label className="mt-5 flex min-h-11 items-start gap-3"><input type="checkbox" checked={takeStock} onChange={(event) => setTakeStock(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-green" /><span>Retirer du stock les articles du catalogue<span className="block text-sm text-muted">Décochez si vous avez déjà mis le stock à jour pour cette vente.</span></span></label>
      </fieldset>
      <label className="block"><span className="mb-1.5 block font-medium">Note interne (facultatif)</span><textarea name="note" rows={2} maxLength={500} className="field" /><span className="mt-1.5 block text-sm text-muted">Visible seulement par vous, jamais sur le reçu.</span></label>
      <div>
        <p className="flex items-baseline justify-between gap-4 border-t border-line pt-5"><span>Total</span><span className="font-display text-2xl font-semibold">{money(total)}</span></p>
        <FormError message={error} />
        <button type="submit" disabled={busy} className="btn-green mt-5">{busy ? 'Enregistrement…' : 'Enregistrer et créer le reçu'}</button>
      </div>
    </form>
  );
}
