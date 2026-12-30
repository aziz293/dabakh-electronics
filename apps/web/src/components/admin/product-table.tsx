'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CONDITION, warranty } from '@/lib/format';
import type { Product } from '@/lib/types';
import { priceFrom } from '@/lib/variants';
import { AvailableToggle } from './available-toggle';
import { ProductVisual } from '../product-visual';

export function ProductTable({ products }: { products: Product[] }) {
  const [filter, setFilter] = useState('');
  const wanted = filter.trim().toLowerCase();
  const shown = products.filter(({ name, brand, category }) => `${name} ${brand} ${category.name}`.toLowerCase().includes(wanted));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl sm:text-4xl">Produits</h1><Link href="/admin/produits/nouveau" className="btn-sun"><Plus className="size-5" aria-hidden />Ajouter un produit</Link></div>
      <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filtrer les produits" placeholder="Nom, marque ou catégorie" className="field mb-5 max-w-md" />
      <div className="overflow-x-auto">
        <table className="w-full min-w-200 text-left">
          <thead className="text-muted"><tr className="border-b border-line *:py-2.5 *:pr-4 *:font-normal"><th>Produit</th><th>Catégorie</th><th>État et garantie</th><th className="text-right">Prix</th><th>Disponibilité</th><th>Affichage</th></tr></thead>
          <tbody>
            {shown.map((product) => (
              <tr key={product.id} className="border-b border-line *:py-2.5 *:pr-4 hover:bg-mist/60">
                <td><Link href={`/admin/produits/${product.id}`} className="flex items-center gap-3 font-medium hover:text-green"><ProductVisual product={product} sizes="52px" inset="p-1.5" className="size-13 shrink-0 rounded-lg" />{product.name}</Link></td>
                <td className="text-muted">{product.category.name}</td>
                <td>{product.condition ? [CONDITION[product.condition], product.warrantyMonths !== null && warranty(product.warrantyMonths).toLowerCase()].filter(Boolean).join(', ') : <span className="font-medium text-alert">À préciser</span>}</td>
                <td className="text-right whitespace-nowrap tabular-nums">{priceFrom(product)}</td>
                <td><AvailableToggle key={String(product.available)} product={product} /></td>
                <td>{product.active ? 'En ligne' : <span className="text-muted">Masqué</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="py-10 text-center text-muted">Aucun produit trouvé.</p>}
      </div>
    </>
  );
}
