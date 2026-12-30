'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ProductSheet } from '@/lib/types';
import { priceFrom } from '@/lib/variants';
import { QuickAdd } from './add-to-cart';
import { CompareRemove, compareUrl } from './compare';
import { ProductVisual } from './product-visual';

interface Row { label: string; values: (string | undefined)[] }

const normal = (text = '') => text.trim().toLowerCase().replace(/'/g, '’');

/** Une ligne par caractéristique présente dans au moins un produit, dans l'ordre des fiches techniques. */
function compareRows(products: ProductSheet[]) {
  const groups = new Map<string, Map<string, Row>>();
  products.forEach(({ sheet }, column) => {
    for (const { title, specs } of sheet) {
      const rows = groups.get(title) ?? new Map<string, Row>();
      groups.set(title, rows);
      for (const { label, value } of specs) {
        const row = rows.get(normal(label)) ?? { label, values: products.map(() => undefined) };
        rows.set(normal(label), row);
        row.values[column] = row.values[column] ? `${row.values[column]}, ${value}` : value;
      }
    }
  });
  return [...groups].map(([title, rows]) => ({ title, rows: [...rows.values()] }));
}

const differs = ({ values }: Row) => new Set(values.map(normal)).size > 1;

export function CompareTable({ products }: { products: ProductSheet[] }) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const slugs = products.map(({ product }) => product.slug);
  const cheapest = Math.min(...products.map(({ product }) => product.price));
  const samePrice = products.every(({ product }) => product.price === cheapest);
  const groups = compareRows(products)
    .map((group) => ({ ...group, rows: onlyDifferences ? group.rows.filter(differs) : group.rows }))
    .filter(({ rows }) => rows.length);

  return (
    <>
      <label className="mb-5 inline-flex min-h-11 items-center gap-3"><input type="checkbox" checked={onlyDifferences} onChange={(event) => setOnlyDifferences(event.target.checked)} className="size-5 accent-green" />Afficher seulement les différences</label>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full table-fixed border-collapse text-left" style={{ minWidth: `${products.length * 9.5 + 7.5}rem` }}>
          <colgroup><col className="w-30 sm:w-48" />{slugs.map((slug) => <col key={slug} />)}</colgroup>
          <thead>
            <tr className="align-top">
              <td className="sticky left-0 z-10 bg-white" />
              {products.map(({ product }) => (
                <th key={product.id} scope="col" className="px-2 pb-6 font-normal sm:px-3">
                  <div className="relative"><Link href={`/produit/${product.slug}`} tabIndex={-1} aria-hidden><ProductVisual product={product} className="rounded-2xl" /></Link><CompareRemove slug={product.slug} name={product.name} href={compareUrl(slugs.filter((slug) => slug !== product.slug))} /></div>
                  <Link href={`/produit/${product.slug}`} className="mt-3 block font-display leading-snug font-medium hover:text-green">{product.name}</Link>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="font-display font-semibold whitespace-nowrap sm:text-lg">{priceFrom(product)}</span>{!product.colors.length && !product.capacities.length && <QuickAdd product={{ id: product.id, name: product.name, available: product.available }} />}</div>
                  <span className="mt-1 block text-sm text-muted">{product.available ? 'Disponible' : 'Indisponible'}{!samePrice && product.price === cheapest && ', le moins cher'}</span>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map(({ title, rows }) => (
            <tbody key={title}>
              <tr><th scope="rowgroup" colSpan={products.length + 1} className="border-b border-green pt-7 pb-2 font-display text-lg font-semibold text-green"><span className="sticky left-0">{title}</span></th></tr>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-line align-top">
                  <th scope="row" className="sticky left-0 z-10 bg-white py-3 pr-3 font-normal break-words hyphens-auto text-muted">{row.label}</th>
                  {row.values.map((value, i) => <td key={slugs[i]} className={`px-2 py-3 break-words sm:px-3 ${!onlyDifferences && differs(row) ? 'bg-mist font-medium' : ''}`}>{value ?? <span className="font-normal text-muted">Non précisé</span>}</td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {onlyDifferences && !groups.length && <p className="mt-6 text-muted">Les fiches de ces articles sont identiques.</p>}
    </>
  );
}
