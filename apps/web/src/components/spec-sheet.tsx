import { FileDown } from 'lucide-react';
import type { ProductSheet } from '@/lib/types';

export function SpecSheet({ slug, sheet }: { slug: string; sheet: ProductSheet['sheet'] }) {
  return (
    <section className="mt-16" aria-labelledby="fiche">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 id="fiche" className="text-3xl">Fiche technique</h2>
        <a href={`/api/products/${slug}/fiche.pdf`} target="_blank" className="btn-line"><FileDown className="size-5" aria-hidden />Fiche en PDF</a>
      </div>
      <div className="gap-x-16 lg:columns-2">
        {sheet.map(({ title, specs }) => (
          <div key={title} className="mb-8 break-inside-avoid">
            <h3 className="border-b border-green pb-2 text-lg text-green">{title}</h3>
            <dl className="divide-y divide-line border-b border-line">
              {specs.map(({ label, value }, i) => <div key={i} className="grid grid-cols-[minmax(7rem,1fr)_1.6fr] gap-4 py-3"><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
