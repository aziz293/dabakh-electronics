'use client';

import { Plus, X } from 'lucide-react';
import type { ProductCapacity } from '@/lib/types';
import { uuid } from '@/lib/uuid';
import { Field } from '../field';
import type { ColorDraft } from './color-fields';

export interface CapacityDraft { id: string; name: string; price: string; oldPrice: string; stock: string; stocks: Record<string, string> }

const COMMON = ['64 Go', '128 Go', '256 Go', '512 Go', '1 To'];
const text = (value: number | null) => String(value ?? '');

export const capacityDrafts = (capacities: ProductCapacity[] = []): CapacityDraft[] =>
  capacities.map(({ id, name, price, oldPrice, stock, stocks }) => ({ id, name, price: text(price), oldPrice: text(oldPrice), stock: text(stock), stocks: Object.fromEntries(Object.entries(stocks).map(([color, count]) => [color, text(count)])) }));

/** Stock d'une combinaison. La première capacité, ou la première couleur, reprend le stock déjà saisi. */
export function cell(capacity: CapacityDraft, color: ColorDraft, capacities: CapacityDraft[], colors: ColorDraft[]) {
  return capacity.stocks[color.id] ?? (colors.length === 1 ? capacity.stock : capacities.length === 1 ? color.stock : '0');
}

export const capacityTotal = (capacity: CapacityDraft, capacities: CapacityDraft[], colors: ColorDraft[]) =>
  colors.length ? colors.reduce((sum, color) => sum + (Number(cell(capacity, color, capacities, colors)) || 0), 0) : Number(capacity.stock) || 0;

/** Écrit les stocks affichés par défaut, qui dépendent du nombre de couleurs et de capacités, avant de changer ce nombre. */
export const freezeStocks = (capacities: CapacityDraft[], colors: ColorDraft[]): CapacityDraft[] =>
  capacities.map((capacity) => ({
    ...capacity,
    stock: colors.length ? String(capacityTotal(capacity, capacities, colors)) : capacity.stock,
    stocks: Object.fromEntries(colors.map((color) => [color.id, cell(capacity, color, capacities, colors)])),
  }));

export const capacitiesBody = (capacities: CapacityDraft[], colors: ColorDraft[]) =>
  capacities.map((capacity) => ({
    id: capacity.id, name: capacity.name, price: Number(capacity.price), oldPrice: capacity.oldPrice ? Number(capacity.oldPrice) : null,
    stock: capacityTotal(capacity, capacities, colors),
    stocks: Object.fromEntries(colors.map((color) => [color.id, Number(cell(capacity, color, capacities, colors))])),
  }));

export function CapacityFields({ capacities, colors, onChange, first }: { capacities: CapacityDraft[]; colors: ColorDraft[]; onChange: (update: (current: CapacityDraft[]) => CapacityDraft[]) => void; first: () => Pick<CapacityDraft, 'price' | 'oldPrice' | 'stock'> }) {
  const change = (id: string, values: Partial<CapacityDraft>) => onChange((current) => current.map((capacity) => (capacity.id === id ? { ...capacity, ...values } : capacity)));
  const add = (name: string) => {
    const start = capacities.length ? { price: '', oldPrice: '', stock: '0' } : first();
    onChange((current) => [
      ...freezeStocks(current, colors),
      { id: uuid(), name, ...start, stocks: current.length ? Object.fromEntries(colors.map((color) => [color.id, '0'])) : {} },
    ]);
  };
  const free = COMMON.filter((name) => !capacities.some((capacity) => capacity.name.trim().toLowerCase() === name.toLowerCase()));
  const chip = 'inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 hover:border-green hover:text-green';

  return (
    <fieldset>
      <legend className="mb-1 font-display text-xl font-semibold">Capacités</legend>
      <p className="mb-4 text-muted">Facultatif. Chaque capacité a son prix. Retirez alors la capacité du nom du produit : « iPhone 16 » plutôt que « iPhone 16 128 Go ».</p>
      <ul className="space-y-4">
        {capacities.map((capacity) => (
          <li key={capacity.id} className="rounded-2xl border border-line p-4">
            <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
              <Field label="Capacité" value={capacity.name} onChange={(event) => change(capacity.id, { name: event.target.value })} required maxLength={40} placeholder="128 Go" className="max-sm:col-span-2" />
              <Field label="Prix (F CFA)" type="number" min={1} step={1} value={capacity.price} onChange={(event) => change(capacity.id, { price: event.target.value })} required className="max-sm:row-start-2" />
              <Field label="Ancien prix" type="number" min={1} step={1} value={capacity.oldPrice} onChange={(event) => change(capacity.id, { oldPrice: event.target.value })} className="max-sm:row-start-2" />
              <button type="button" onClick={() => window.confirm(`Retirer la capacité « ${capacity.name} » et son stock ?`) && onChange((current) => current.filter(({ id }) => id !== capacity.id))} aria-label={`Retirer la capacité ${capacity.name}`} className="grid size-12 place-items-center rounded-full text-muted hover:bg-mist hover:text-alert max-sm:col-start-3 max-sm:row-start-1"><X className="size-5" /></button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {colors.length
                ? colors.map((color) => <Field key={color.id} label={`Stock ${color.name || 'sans nom'}`} type="number" min={0} step={1} value={cell(capacity, color, capacities, colors)} onChange={(event) => change(capacity.id, { stocks: { ...capacity.stocks, [color.id]: event.target.value } })} required />)
                : <Field label="Stock" type="number" min={0} step={1} value={capacity.stock} onChange={(event) => change(capacity.id, { stock: event.target.value })} required />}
            </div>
          </li>
        ))}
      </ul>
      {capacities.length < 8 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {free.map((name) => <button key={name} type="button" onClick={() => add(name)} aria-label={`Ajouter la capacité ${name}`} className={chip}>{name}</button>)}
          <button type="button" onClick={() => add('')} className={chip}><Plus className="size-4" aria-hidden />Autre capacité</button>
        </div>
      )}
    </fieldset>
  );
}
