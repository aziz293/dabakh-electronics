'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import type { Product } from '@/lib/types';

/** Change la disponibilité d'un produit sans ouvrir sa fiche. */
export function AvailableToggle({ product }: { product: Pick<Product, 'id' | 'name' | 'available'> }) {
  const router = useRouter();
  const [available, setAvailable] = useState(product.available);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      await request(`/admin/products/${product.id}/availability`, { method: 'PATCH', body: { available: !available } });
      setAvailable(!available);
      router.refresh();
    } catch (cause) { window.alert((cause as Error).message); }
    setBusy(false);
  }

  return (
    <button type="button" role="switch" aria-checked={available} aria-label={`Disponible : ${product.name}`} disabled={busy} onClick={toggle} className="group inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap disabled:opacity-60">
      <span className="h-6 w-10 shrink-0 rounded-full bg-muted/45 p-1 transition-colors group-aria-checked:bg-green"><span className="block size-4 rounded-full bg-white transition-transform group-aria-checked:translate-x-4" /></span>
      <span className={available ? '' : 'font-medium text-alert'}>{available ? 'Disponible' : 'Indisponible'}</span>
    </button>
  );
}
