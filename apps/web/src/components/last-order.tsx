'use client';

import { useEffect, useState } from 'react';
import type { Order } from '@/lib/types';
import { site } from '@/lib/site';
import { orderMessage } from '@/lib/whatsapp';
import { LAST_ORDER } from './checkout';
import { OrderView } from './order-view';
import { WhatsAppButton } from './whatsapp-button';

/** Détail de la commande qui vient d'être passée, gardé dans cet onglet seulement. */
export function LastOrder({ number }: { number: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_ORDER) ?? 'null') as Order | null;
      if (saved?.number === number) setOrder(saved);
    } catch {}
  }, [number]);
  return (
    <>
      <div className="mt-7"><WhatsAppButton text={order ? orderMessage(order) : `Bonjour ${site.name}, je viens de passer la commande ${number}.`} label="Continuer sur WhatsApp" className="btn-sun w-full sm:w-auto" /></div>
      <div className="mt-8">{order ? <OrderView order={order} /> : <p className="rounded-2xl bg-mist px-6 py-5">Numéro de commande : <strong className="font-display">{number}</strong></p>}</div>
    </>
  );
}
