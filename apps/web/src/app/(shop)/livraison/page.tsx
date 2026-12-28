import type { Metadata } from 'next';
import Link from 'next/link';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { fee } from '@/lib/format';
import { api } from '@/lib/server';
import type { Zone } from '@/lib/types';

export const metadata: Metadata = { title: 'Livraison et paiement' };

export default async function DeliveryPage() {
  const zones = (await api<Zone[]>('/delivery-zones')) ?? [];
  return (
    <div className="wrap max-w-3xl! pt-10 text-lg">
      <h1 className="text-4xl sm:text-5xl">Livraison et paiement</h1>
      <h2 className="mt-10 mb-3 text-2xl">Tarifs et délais</h2>
      <table className="w-full text-left">
        <thead className="text-base text-muted"><tr className="border-b border-line"><th className="py-2 font-normal">Zone</th><th className="py-2 font-normal">Délai</th><th className="py-2 text-right font-normal">Tarif</th></tr></thead>
        <tbody>{zones.map((zone) => <tr key={zone.id} className="border-b border-line"><td className="py-3 pr-3 font-medium">{zone.name}</td><td className="py-3 pr-3">{zone.delay}</td><td className="py-3 text-right whitespace-nowrap">{fee(zone.fee)}</td></tr>)}</tbody>
      </table>
      <h2 className="mt-12 mb-3 text-2xl">Comment ça se passe</h2>
      <p>Passez votre commande sur le site, puis continuez sur WhatsApp : nous y confirmons la disponibilité et vous envoyons les indications de paiement. Pour une livraison, le paiement se fait d’avance, par Wave ou Orange Money. Si vous retirez votre commande, vous pouvez aussi payer sur place.</p>
      <p className="mt-4">La livraison part une fois le paiement reçu. Son statut est visible à tout moment sur la page <Link href="/suivi" className="link">Suivre ma commande</Link>.</p>
      <div className="mt-8"><WhatsAppButton text="Bonjour, j’ai une question sur la livraison." label="Poser une question sur WhatsApp" /></div>
    </div>
  );
}
