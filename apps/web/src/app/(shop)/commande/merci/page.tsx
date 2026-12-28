import type { Metadata } from 'next';
import Link from 'next/link';
import { LastOrder } from '@/components/last-order';
import { site } from '@/lib/site';

export const metadata: Metadata = { title: 'Commande reçue', robots: { index: false } };

export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ numero?: string }> }) {
  const { numero } = await searchParams;
  return (
    <div className="wrap max-w-3xl! pt-12">
      <h1 className="text-4xl sm:text-5xl">Merci, votre commande est reçue.</h1>
      <p className="mt-4 text-lg text-muted">{site.whatsapp ? 'Dernière étape : envoyez-nous votre commande sur WhatsApp. Nous y confirmons la disponibilité et réglons ensemble le paiement.' : 'Nous vous contactons sur WhatsApp pour confirmer la disponibilité et régler le paiement.'}</p>
      {numero && <LastOrder number={String(numero)} />}
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/suivi" className="btn-green">Suivre ma commande</Link><Link href="/boutique" className="btn-line">Retour à la boutique</Link></div>
    </div>
  );
}
