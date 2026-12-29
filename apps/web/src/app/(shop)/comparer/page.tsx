import type { Metadata } from 'next';
import Link from 'next/link';
import { CompareTable } from '@/components/compare-table';
import { api } from '@/lib/server';
import type { ProductSheet } from '@/lib/types';

export const metadata: Metadata = { title: 'Comparer', robots: { index: false } };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ produits?: string | string[] }> }) {
  const slugs = [...new Set(String((await searchParams).produits ?? '').split(',').filter(Boolean))].slice(0, 3);
  const found = (await Promise.all(slugs.map((slug) => api<ProductSheet>(`/products/${encodeURIComponent(slug)}`)))).filter((entry) => entry !== null);
  // Un lien modifié à la main ne doit pas mélanger les rayons.
  const products = found.filter(({ product }) => product.category.id === found[0].product.category.id);
  const category = products[0]?.product.category;

  return (
    <div className="wrap pt-10">
      <h1 className="text-4xl sm:text-5xl">{category ? `Comparer : ${category.name}` : 'Comparer'}</h1>
      {products.length > 1 ? (
        <div className="mt-6"><CompareTable products={products} />{products.length < 3 && <Link href={`/boutique?category=${category.slug}`} className="btn-line mt-8">Ajouter un troisième article</Link>}</div>
      ) : (
        <div className="mt-8 rounded-2xl bg-mist px-6 py-14 text-center">
          <h2 className="text-2xl">{products.length ? 'Il manque un article' : 'Rien à comparer pour le moment'}</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">Dans la boutique, appuyez sur la balance de deux ou trois articles du même rayon.</p>
          <Link href={category ? `/boutique?category=${category.slug}` : '/boutique'} className="btn-green mt-6">Choisir des articles</Link>
        </div>
      )}
    </div>
  );
}
