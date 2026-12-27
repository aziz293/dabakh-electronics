import Link from 'next/link';
import { OrderTable } from '@/components/admin/order-table';
import { adminApi } from '@/lib/admin';
import { money } from '@/lib/format';
import type { AdminOrder } from '@/lib/types';

interface Stats { revenue: number; pending: number; inProgress: number; delivered: number; lowStock: { id: string; name: string; stock: number }[] }

export default async function Dashboard() {
  const [stats, orders] = await Promise.all([adminApi<Stats>('/stats'), adminApi<{ items: AdminOrder[] }>('/orders?status=pending')]);
  if (!stats || !orders) return null;
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Vue d’ensemble</h1>
      <p className="mt-1 text-muted">Les 30 derniers jours</p>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-6 xl:grid-cols-4">
        {[['Ventes livrées', money(stats.revenue)], ['À confirmer', stats.pending], ['En cours', stats.inProgress], ['Livrées', stats.delivered]].map(([label, value]) => (
          <div key={label}><dt className="text-muted">{label}</dt><dd className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{value}</dd></div>
        ))}
      </dl>
      <div className="mt-10 grid gap-10 2xl:grid-cols-[1fr_20rem]">
        <section className="min-w-0"><h2 className="mb-4 text-2xl">Commandes à confirmer</h2><OrderTable orders={orders.items} empty="Aucune commande en attente." /></section>
        <section>
          <h2 className="mb-4 text-2xl">Stock bas</h2>
          {stats.lowStock.length ? <ul className="divide-y divide-line border-y border-line">{stats.lowStock.map(({ id, name, stock }) => <li key={id}><Link href={`/admin/produits/${id}`} className="flex min-h-12 items-center justify-between gap-4 py-2 hover:text-green"><span>{name}</span><span className={`shrink-0 font-medium ${stock ? '' : 'text-alert'}`}>{stock || 'Rupture'}</span></Link></li>)}</ul> : <p className="text-muted">Tous les articles sont bien approvisionnés.</p>}
        </section>
      </div>
    </>
  );
}
