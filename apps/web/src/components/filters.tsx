'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useOptimistic, useState, useTransition } from 'react';
import { CONDITION } from '@/lib/format';
import type { Category, Condition, ProductPage } from '@/lib/types';

export function Filters({ categories, brands, conditions }: { categories: Category[] } & Pick<ProductPage, 'brands' | 'conditions'>) {
  const router = useRouter();
  // Les cases réagissent tout de suite, sans attendre les résultats.
  const [params, setParams] = useOptimistic<URLSearchParams>(new URLSearchParams(useSearchParams()));
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function set(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    next.delete('page');
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    start(() => {
      setParams(next);
      router.push(`/boutique?${next}`, { scroll: false });
    });
  }

  const category = params.get('category') ?? '';
  const selected = params.get('brand')?.split(',') ?? [];
  const states = params.get('condition')?.split(',') ?? [];
  const active = ['brand', 'condition', 'min', 'max', 'promo', 'available'].filter((key) => params.get(key)).length;
  const box = 'size-5 shrink-0 accent-green';
  const row = 'flex min-h-10 items-center gap-3';

  return (
    <div aria-busy={pending}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-line w-full lg:hidden"><SlidersHorizontal className="size-4" aria-hidden />Filtrer{active > 0 && ` (${active})`}</button>
      <div className={`${open ? 'block' : 'hidden'} space-y-8 pt-6 lg:block lg:pt-0`}>
        <fieldset>
          <legend className="mb-1 font-display text-lg font-medium">Rayon</legend>
          {[{ slug: '', name: 'Tous les rayons' }, ...categories].map(({ slug, name }) => (
            <label key={slug} className={row}><input type="radio" name="category" className={box} checked={category === slug} onChange={() => set({ category: slug, brand: '' })} />{name}</label>
          ))}
        </fieldset>
        {brands.length > 0 && (
          <fieldset>
            <legend className="mb-1 font-display text-lg font-medium">Marque</legend>
            {brands.map(({ name, count }) => (
              <label key={name} className={row}>
                <input type="checkbox" className={box} checked={selected.includes(name)} onChange={(event) => set({ brand: (event.target.checked ? [...selected, name] : selected.filter((brand) => brand !== name)).join(',') })} />
                {name}<span className="ml-auto text-sm text-muted tabular-nums">{count}</span>
              </label>
            ))}
          </fieldset>
        )}
        {(conditions.length > 1 || states.length > 0) && (
          <fieldset>
            <legend className="mb-1 font-display text-lg font-medium">État</legend>
            {(Object.keys(CONDITION) as Condition[]).map((id) => {
              const count = conditions.find(({ name }) => name === id)?.count ?? 0;
              return (count > 0 || states.includes(id)) && (
                <label key={id} className={row}>
                  <input type="checkbox" className={box} checked={states.includes(id)} onChange={(event) => set({ condition: (event.target.checked ? [...states, id] : states.filter((state) => state !== id)).join(',') })} />
                  {CONDITION[id]}<span className="ml-auto text-sm text-muted tabular-nums">{count}</span>
                </label>
              );
            })}
          </fieldset>
        )}
        <form
          key={`${params.get('min')}-${params.get('max')}`}
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            set({ min: String(data.get('min')), max: String(data.get('max')) });
          }}
        >
          <fieldset>
            <legend className="mb-2 font-display text-lg font-medium">Prix (F CFA)</legend>
            <div className="flex items-center gap-2">
              <input name="min" type="number" min={0} inputMode="numeric" defaultValue={params.get('min') ?? ''} placeholder="Min" aria-label="Prix minimum" className="field px-3!" />
              <input name="max" type="number" min={0} inputMode="numeric" defaultValue={params.get('max') ?? ''} placeholder="Max" aria-label="Prix maximum" className="field px-3!" />
              <button type="submit" className="btn-line shrink-0 px-4!">OK</button>
            </div>
          </fieldset>
        </form>
        <fieldset>
          <legend className="sr-only">Disponibilité et promotions</legend>
          <label className={row}><input type="checkbox" className={box} checked={params.get('available') === '1'} onChange={(e) => set({ available: e.target.checked ? '1' : '' })} />Disponibles seulement</label>
          <label className={row}><input type="checkbox" className={box} checked={params.get('promo') === '1'} onChange={(e) => set({ promo: e.target.checked ? '1' : '' })} />En promotion</label>
        </fieldset>
        {active > 0 && <button type="button" onClick={() => set({ brand: '', condition: '', min: '', max: '', promo: '', available: '' })} className="link min-h-11">Effacer les filtres</button>}
      </div>
    </div>
  );
}

export function Sort() {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-3 text-muted">
      <span className="shrink-0">Trier par</span>
      <select
        className="field w-auto! text-ink"
        value={params.get('sort') ?? 'recent'}
        onChange={(event) => {
          const next = new URLSearchParams(params);
          next.set('sort', event.target.value);
          next.delete('page');
          router.push(`/boutique?${next}`, { scroll: false });
        }}
      >
        <option value="recent">Nouveautés</option>
        <option value="price_asc">Prix croissant</option>
        <option value="price_desc">Prix décroissant</option>
        <option value="name">Nom</option>
      </select>
    </label>
  );
}
