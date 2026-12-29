import type { Metadata } from 'next';
import Link from 'next/link';
import { LastOrder } from '@/components/last-order';

export const metadata: Metadata = { title: 'Commande enregistrée', robots: { index: false } };

export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ numero?: string }> }) {
  const { numero } = await searchParams;
  return (
    <div className="wrap max-w-3xl! pt-12">
      <h1 className="text-4xl sm:text-5xl">Votre commande est enregistrée.</h1>
      <p className="mt-4 text-lg text-muted">WhatsApp s’ouvre avec votre commande déjà écrite. Envoyez le message : nous convenons ensemble du paiement et de la livraison.</p>
      {numero && <LastOrder number={String(numero)} />}
      <Link href="/boutique" className="btn-line mt-8">Retour à la boutique</Link>
    </div>
  );
}
