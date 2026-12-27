import type { Metadata } from 'next';
import { TrackForm } from '@/components/track-form';

export const metadata: Metadata = { title: 'Suivre ma commande' };

export default function TrackPage() {
  return (
    <div className="wrap max-w-3xl! pt-10">
      <h1 className="text-4xl sm:text-5xl">Suivre ma commande</h1>
      <p className="mt-4 mb-8 text-lg text-muted">Saisissez le numéro reçu à la commande et le téléphone utilisé.</p>
      <TrackForm />
    </div>
  );
}
