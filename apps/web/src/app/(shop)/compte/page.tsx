import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logout } from '@/components/logout';
import { OrderView } from '@/components/order-view';
import { api, getUser } from '@/lib/server';
import type { Order } from '@/lib/types';

export const metadata: Metadata = { title: 'Mon compte' };

export default async function AccountPage() {
  const user = await getUser();
  if (!user) redirect('/connexion?retour=/compte');
  const orders = (await api<Order[]>('/orders/mine', { headers: { cookie: (await cookies()).toString() } })) ?? [];
  return (
    <div className="wrap max-w-4xl! pt-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-4xl sm:text-5xl">Bonjour {user.name.split(' ')[0]}</h1><p className="mt-2 text-muted">{user.email}</p></div>
        <div className="flex flex-wrap gap-3">{user.role === 'admin' && <Link href="/admin" className="btn-green">Administration</Link>}<Logout className="btn-line" /></div>
      </div>
      <h2 className="mt-12 mb-5 text-2xl">Vos commandes</h2>
      {orders.length ? <div className="space-y-5">{orders.map((order) => <OrderView key={order.id} order={order} />)}</div> : (
        <div className="rounded-2xl bg-mist px-6 py-12 text-center"><p>Vous n’avez pas encore passé de commande avec ce compte.</p><Link href="/boutique" className="btn-green mt-5">Voir la boutique</Link></div>
      )}
    </div>
  );
}
