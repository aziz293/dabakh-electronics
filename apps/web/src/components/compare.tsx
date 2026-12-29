'use client';

import { Check, Scale, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';

export const MAX_COMPARE = 3;
const KEY = 'dabakh.comparaison';
export interface CompareItem { slug: string; name: string; category: string }

interface Compare {
  items: CompareItem[];
  toggle: (item: CompareItem) => void;
  remove: (slug: string) => void;
}

const CompareContext = createContext<Compare | null>(null);
export const compareUrl = (slugs: string[]) => `/comparer?produits=${slugs.join(',')}`;

function read(): CompareItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((item) => typeof item?.slug === 'string' && typeof item.name === 'string' && typeof item.category === 'string').slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [items, setItems] = useState<CompareItem[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => setItems(read()), []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const save = useCallback((next: CompareItem[]) => {
    setItems(next);
    setNotice('');
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, []);

  const value = useMemo<Compare>(() => ({
    items,
    remove: (slug) => save(items.filter((item) => item.slug !== slug)),
    toggle: (item) => {
      if (items.some(({ slug }) => slug === item.slug)) return save(items.filter(({ slug }) => slug !== item.slug));
      if (items.length && items[0].category !== item.category) return setNotice('Comparez des articles du même rayon. Videz la liste pour en changer.');
      if (items.length >= MAX_COMPARE) return setNotice(`${MAX_COMPARE} articles maximum. Retirez-en un pour en ajouter un autre.`);
      save([...items, item]);
    },
  }), [items, save]);

  const visible = items.length > 0 && pathname !== '/comparer';
  return (
    <CompareContext value={value}>
      {children}
      {visible && (
        <aside aria-label="Comparaison" className="sticky bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur">
          <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
            <p role="status" className={`min-w-0 flex-1 basis-60 ${notice ? 'font-medium text-alert' : ''}`}>
              {notice || <span className="line-clamp-1">{items.length === 1 ? `${items[0].name} : ajoutez un autre article à comparer` : items.map(({ name }) => name).join(', ')}</span>}
            </p>
            <button type="button" onClick={() => save([])} className="min-h-11 px-2 text-muted hover:text-alert">Vider</button>
            {items.length > 1 && <Link href={compareUrl(items.map(({ slug }) => slug))} className="btn-green min-h-11! px-5!"><Scale className="size-4.5" aria-hidden />Comparer ({items.length})</Link>}
          </div>
        </aside>
      )}
    </CompareContext>
  );
}

export function useCompare() {
  const compare = use(CompareContext);
  if (!compare) throw new Error('useCompare doit être utilisé dans CompareProvider');
  return compare;
}

export function CompareToggle({ item, compact = false }: { item: CompareItem; compact?: boolean }) {
  const { items, toggle } = useCompare();
  const active = items.some(({ slug }) => slug === item.slug);
  const Icon = active ? Check : Scale;
  if (compact) {
    return (
      <button type="button" onClick={() => toggle(item)} aria-pressed={active} aria-label={`Comparer ${item.name}`} title="Comparer" className="absolute right-2 bottom-2 z-10 grid size-10 place-items-center rounded-full bg-white/85 text-green transition-colors hover:bg-white aria-pressed:bg-green aria-pressed:text-white">
        <Icon className="size-4.5" aria-hidden />
      </button>
    );
  }
  return <button type="button" onClick={() => toggle(item)} aria-pressed={active} className="btn-line flex-1 aria-pressed:border-green aria-pressed:text-green"><Icon className="size-5" aria-hidden />{active ? 'Dans la comparaison' : 'Comparer'}</button>;
}

/** Retire un article de la page de comparaison et de la liste enregistrée. */
export function CompareRemove({ slug, name, href }: { slug: string; name: string; href: string }) {
  const { remove } = useCompare();
  return <Link href={href} onClick={() => remove(slug)} aria-label={`Retirer ${name}`} className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-white/85 text-muted hover:text-alert"><X className="size-4.5" aria-hidden /></Link>;
}
