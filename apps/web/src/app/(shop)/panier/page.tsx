import type { Metadata } from 'next';
import { CartView } from '@/components/cart-view';
import { getUser } from '@/lib/server';

export const metadata: Metadata = { title: 'Panier' };

export default async function CartPage() {
  const user = await getUser();
  return <div className="wrap pt-10"><h1 className="mb-8 text-4xl sm:text-5xl">Votre panier</h1><CartView user={user} /></div>;
}
