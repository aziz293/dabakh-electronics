'use client';

import { Plus, X } from 'lucide-react';
import type { ProductColor } from '@/lib/types';
import { uuid } from '@/lib/uuid';
import { Field } from '../field';
import { PhotoPicker } from './photo-picker';

type Update = (update: (current: ProductColor[]) => ProductColor[]) => void;

const COMMON = [
  ['Noir', '#24272B'], ['Blanc', '#F3F4F1'], ['Gris', '#8C9196'], ['Bleu', '#5E86D6'], ['Vert', '#5F8F74'],
  ['Rose', '#E9A5B3'], ['Rouge', '#C2332F'], ['Violet', '#8D7CC3'], ['Doré', '#D9BC8C'],
];


export function ColorFields({ colors, onChange, onBusy }: { colors: ProductColor[]; onChange: Update; onBusy: (change: 1 | -1) => void }) {
  const change = (id: string, values: Partial<ProductColor>) => onChange((current) => current.map((color) => (color.id === id ? { ...color, ...values } : color)));
  const add = (name: string, hex: string) => onChange((current) => [...current, { id: uuid(), name, hex, available: true, images: [] }]);
  const free = COMMON.filter(([name]) => !colors.some((color) => color.name.trim().toLowerCase() === name.toLowerCase()));

  return (
    <fieldset>
      <legend className="mb-1 font-display text-xl font-semibold">Couleurs</legend>
      <p className="mb-4 text-muted">Facultatif. Le client clique sur une couleur et le produit change à l’écran. Ajoutez des photos à chaque couleur ; sans aucune photo, c’est l’illustration qui prend la teinte.</p>
      <ul className="space-y-4">
        {colors.map((color) => (
          <li key={color.id} className="rounded-2xl border border-line p-4">
            <div className="grid grid-cols-[3.5rem_1fr_auto] items-end gap-3">
              <label><span className="mb-1.5 block font-medium">Teinte</span><input type="color" value={color.hex} onChange={(event) => change(color.id, { hex: event.target.value })} className="h-12 w-full rounded-xl border border-line bg-white p-1" /></label>
              <Field label="Nom de la couleur" value={color.name} onChange={(event) => change(color.id, { name: event.target.value })} required maxLength={40} placeholder="Noir" />
              <button type="button" onClick={() => (color.images.length ? window.confirm(`Retirer la couleur « ${color.name} » et ses photos ?`) : true) && onChange((current) => current.filter(({ id }) => id !== color.id))} aria-label={`Retirer la couleur ${color.name}`} className="grid size-12 place-items-center rounded-full text-muted hover:bg-mist hover:text-alert max-sm:col-start-3 max-sm:row-start-1"><X className="size-5" /></button>
            </div>
            <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={color.available} onChange={(event) => change(color.id, { available: event.target.checked })} className="size-5 accent-green" />Disponible</label>
            <p className="mt-2 mb-2 font-medium">Photos</p>
            <PhotoPicker onBusy={onBusy} images={color.images} name={`Photo ${color.name}`} onChange={(update) => onChange((current) => current.map((other) => (other.id === color.id ? { ...other, images: update(other.images) } : other)))} />
          </li>
        ))}
      </ul>
      {colors.length < 12 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {free.map(([name, hex]) => <button key={name} type="button" onClick={() => add(name, hex)} aria-label={`Ajouter la couleur ${name}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 hover:border-green hover:text-green"><span className="size-4.5 rounded-full ring-1 ring-ink/25 ring-inset" style={{ background: hex }} aria-hidden />{name}</button>)}
          <button type="button" onClick={() => add('', '#7A7A7A')} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 hover:border-green hover:text-green"><Plus className="size-4" aria-hidden />Autre couleur</button>
        </div>
      )}
    </fieldset>
  );
}
