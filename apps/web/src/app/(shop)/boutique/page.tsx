import type { Metadata } from 'next';
import Link from 'next/link';
import { Filters, Sort } from '@/components/filters';
import { ProductGrid } from '@/components/product-card';
import { api, getCategories } from '@/lib/server';
import type { ProductPage } from '@/lib/types';

const KEYS = ['q', 'category', 'brand', 'condition', 'min', 'max', 'promo', 'available', 'sort', 'page'];
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function heading(searchParams: Props['searchParams']) {
  const { q, category, promo } = await searchParams;
  if (q) return `Résultats pour « ${q} »`;
  const found = (await getCategories()).find(({ slug }) => slug === category);
  return found?.name ?? (promo ? 'Promotions' : 'Toute la boutique');
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: await heading(searchParams) };
}

export default async function Shop({ searchParams }: Props) {
  const raw = await searchParams;
  const params = new URLSearchParams(KEYS.flatMap((key) => (raw[key] ? [[key, String(raw[key])]] : [])));
  const [categories, title, found] = await Promise.all([getCategories(), heading(searchParams), api<ProductPage>(`/products?${params}`)]);
  const { items, total, page, pages, brands, conditions } = found ?? { items: [], total: 0, page: 1, pages: 1, brands: [], conditions: [] };
  const pageLink = (n: number) => {
    const next = new URLSearchParams(params);
    next.set('page', String(n));
    return `/boutique?${next}`;
  };

  return (
    <div className="wrap pt-10">
      <h1 className="text-4xl break-words sm:text-5xl">{title}</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside aria-label="Filtres"><Filters categories={categories} brands={brands} conditions={conditions} /></aside>
        <section aria-label="Produits">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted" aria-live="polite">{total} article{total > 1 ? 's' : ''}</p>
            <Sort />
          </div>
          {items.length ? <ProductGrid products={items} columns={3} /> : (
            <div className="rounded-2xl bg-mist px-6 py-14 text-center">
              <h2 className="text-2xl">Aucun article ne correspond</h2>
              <p className="mx-auto mt-2 max-w-sm text-muted">Essayez un autre mot, ou retirez un filtre pour élargir la recherche.</p>
              <Link href="/boutique" className="btn-green mt-6">Voir toute la boutique</Link>
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-4">
              {page > 1 && <Link href={pageLink(page - 1)} className="btn-line">Précédent</Link>}
              <span className="text-muted tabular-nums">Page {page} sur {pages}</span>
              {page < pages && <Link href={pageLink(page + 1)} className="btn-line">Suivant</Link>}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
