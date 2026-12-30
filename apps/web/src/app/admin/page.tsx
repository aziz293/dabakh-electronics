import Link from 'next/link';
import { OrderTable } from '@/components/admin/order-table';
import { adminApi } from '@/lib/admin';
import { money } from '@/lib/format';
import type { Order } from '@/lib/types';

interface Stats { revenue: number; pending: number; sold: number; unavailable: { id: string; name: string }[] }

export default async function Dashboard() {
  const [stats, orders] = await Promise.all([adminApi<Stats>('/stats'), adminApi<{ items: Order[] }>('/orders?status=pending')]);
  if (!stats || !orders) return null;
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Vue d’ensemble</h1>
      <p className="mt-1 text-muted">Les 30 derniers jours</p>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-6 xl:grid-cols-3">
        {[['Ventes', money(stats.revenue)], ['Commandes à traiter', stats.pending], ['Commandes vendues', stats.sold]].map(([label, value]) => (
          <div key={label}><dt className="text-muted">{label}</dt><dd className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{value}</dd></div>
        ))}
      </dl>
      <div className="mt-10 grid gap-10 2xl:grid-cols-[1fr_20rem]">
        <section className="min-w-0"><h2 className="mb-4 text-2xl">Commandes à traiter</h2><OrderTable orders={orders.items} empty="Aucune commande en attente." /></section>
        <section>
          <h2 className="mb-4 text-2xl">Indisponibles</h2>
          {stats.unavailable.length ? <ul className="divide-y divide-line border-y border-line">{stats.unavailable.map(({ id, name }) => <li key={id}><Link href={`/admin/produits/${id}`} className="flex min-h-12 items-center py-2 hover:text-green">{name}</Link></li>)}</ul> : <p className="text-muted">Tous vos produits en ligne peuvent être commandés.</p>}
        </section>
      </div>
    </>
  );
}
