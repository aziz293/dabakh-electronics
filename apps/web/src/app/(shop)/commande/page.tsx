import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout';
import { api, getUser } from '@/lib/server';
import type { Zone } from '@/lib/types';

export const metadata: Metadata = { title: 'Commande', robots: { index: false } };

export default async function CheckoutPage() {
  const [user, zones] = await Promise.all([getUser(), api<Zone[]>('/delivery-zones')]);
  return <div className="wrap pt-10"><h1 className="mb-8 text-4xl sm:text-5xl">Commande</h1><Checkout user={user} zones={zones ?? []} /></div>;
}
