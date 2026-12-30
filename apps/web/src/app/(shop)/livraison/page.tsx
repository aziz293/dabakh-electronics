import type { Metadata } from 'next';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { money } from '@/lib/format';
import { api } from '@/lib/server';
import { site } from '@/lib/site';
import type { Zone } from '@/lib/types';

export const metadata: Metadata = { title: 'Livraison et paiement' };

export default async function DeliveryPage() {
  const zones = (await api<Zone[]>('/delivery-zones')) ?? [];
  return (
    <div className="wrap max-w-3xl! pt-10 text-lg">
      <h1 className="text-4xl sm:text-5xl">Livraison et paiement</h1>
      <h2 className="mt-10 mb-3 text-2xl">Tarifs de livraison</h2>
      <table className="w-full text-left">
        <thead className="text-base text-muted"><tr className="border-b border-line"><th className="py-2 font-normal">Zone</th><th className="py-2 font-normal">Délai</th><th className="py-2 text-right font-normal">Tarif</th></tr></thead>
        <tbody>{zones.map((zone) => <tr key={zone.id} className="border-b border-line"><td className="py-3 pr-3 font-medium">{zone.name}</td><td className="py-3 pr-3">{zone.delay}</td><td className="py-3 text-right whitespace-nowrap">{money(zone.fee)}</td></tr>)}</tbody>
      </table>
      <h2 className="mt-12 mb-3 text-2xl">Comment ça se passe</h2>
      <p>Passez votre commande sur le site, puis envoyez-la nous sur WhatsApp. Nous confirmons la disponibilité et le délai, puis nous convenons du paiement et de la livraison. Le paiement se fait avant la livraison, ou sur place.</p>
      <h2 className="mt-12 mb-3 text-2xl">Venir sur place</h2>
      <address className="not-italic">{site.address}</address>
      <div className="mt-8"><WhatsAppButton text="Bonjour, j’ai une question sur la livraison." label="Poser une question sur WhatsApp" /></div>
    </div>
  );
}
