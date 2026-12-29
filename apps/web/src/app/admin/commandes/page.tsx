import { Plus } from 'lucide-react';
import Link from 'next/link';
import { OrderTable } from '@/components/admin/order-table';
import { adminApi } from '@/lib/admin';
import { STATUS } from '@/lib/format';
import type { Order } from '@/lib/types';

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { status = '', page = '1' } = await searchParams;
  const url = (s: string, p: string | number) => `?${new URLSearchParams({ ...(s && { status: s }), page: String(p) })}`;
  const found = (await adminApi<{ items: Order[]; total: number; page: number; pages: number }>(`/orders${url(status, page)}`)) ?? { items: [], total: 0, page: 1, pages: 1 };
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl sm:text-4xl">Commandes</h1><Link href="/admin/commandes/nouvelle" className="btn-green"><Plus className="size-4" aria-hidden />Vente hors site</Link></div>
      <nav aria-label="Filtrer par statut" className="my-6 flex flex-wrap gap-2">
        {[['', 'Toutes'], ...Object.entries(STATUS)].map(([id, name]) => <Link key={id} href={`/admin/commandes${url(id, 1)}`} aria-current={status === id ? 'page' : undefined} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 hover:border-green aria-[current]:border-green aria-[current]:bg-green aria-[current]:text-white">{name}</Link>)}
      </nav>
      <OrderTable orders={found.items} empty="Aucune commande ici pour le moment." />
      {found.pages > 1 && <nav aria-label="Pages" className="mt-8 flex items-center gap-4">{found.page > 1 && <Link href={`/admin/commandes${url(status, found.page - 1)}`} className="btn-line">Précédent</Link>}<span className="text-muted">Page {found.page} sur {found.pages}</span>{found.page < found.pages && <Link href={`/admin/commandes${url(status, found.page + 1)}`} className="btn-line">Suivant</Link>}</nav>}
    </>
  );
}
