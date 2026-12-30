'use client';

import { Plus, X } from 'lucide-react';
import type { ProductCapacity, ProductColor } from '@/lib/types';
import { uuid } from '@/lib/uuid';
import { Field } from '../field';

export type CapacityDraft = Omit<ProductCapacity, 'price' | 'oldPrice'> & { price: string; oldPrice: string };

const COMMON = ['64 Go', '128 Go', '256 Go', '512 Go', '1 To'];

export const capacityDrafts = (capacities: ProductCapacity[] = []): CapacityDraft[] =>
  capacities.map(({ price, oldPrice, ...capacity }) => ({ ...capacity, price: String(price), oldPrice: String(oldPrice ?? '') }));

export const capacitiesBody = (capacities: CapacityDraft[]) =>
  capacities.map(({ price, oldPrice, ...capacity }) => ({ ...capacity, price: Number(price), oldPrice: oldPrice ? Number(oldPrice) : null }));

/** first : prix déjà saisi pour le produit, repris par la première capacité ajoutée. */
export function CapacityFields({ capacities, colors, onChange, first }: { capacities: CapacityDraft[]; colors: ProductColor[]; onChange: (update: (current: CapacityDraft[]) => CapacityDraft[]) => void; first: Pick<CapacityDraft, 'price' | 'oldPrice'> }) {
  const change = (id: string, values: Partial<CapacityDraft>) => onChange((current) => current.map((capacity) => (capacity.id === id ? { ...capacity, ...values } : capacity)));
  const add = (name: string) => onChange((current) => [...current, { id: uuid(), name, available: true, without: [], ...(current.length ? { price: '', oldPrice: '' } : first) }]);
  const toggle = ({ id, without }: CapacityDraft, color: string) => change(id, { without: without.includes(color) ? without.filter((other) => other !== color) : [...without, color] });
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
              <button type="button" onClick={() => window.confirm(`Retirer la capacité « ${capacity.name} » ?`) && onChange((current) => current.filter(({ id }) => id !== capacity.id))} aria-label={`Retirer la capacité ${capacity.name}`} className="grid size-12 place-items-center rounded-full text-muted hover:bg-mist hover:text-alert max-sm:col-start-3 max-sm:row-start-1"><X className="size-5" /></button>
            </div>
            <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={capacity.available} onChange={(event) => change(capacity.id, { available: event.target.checked })} className="size-5 accent-green" />Disponible</label>
            {capacity.available && colors.length > 0 && (
              <fieldset className="mt-1">
                <legend className="text-muted">Couleurs proposées dans cette capacité</legend>
                <div className="flex flex-wrap gap-x-6">
                  {colors.map((color) => <label key={color.id} className="flex min-h-11 items-center gap-2.5"><input type="checkbox" checked={!capacity.without.includes(color.id)} onChange={() => toggle(capacity, color.id)} className="size-5 accent-green" />{color.name || 'Sans nom'}</label>)}
                </div>
              </fieldset>
            )}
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
