'use client';

import { useEffect, useState } from 'react';
import { site } from '@/lib/site';
import type { Order } from '@/lib/types';
import { orderMessage, whatsappLink } from '@/lib/whatsapp';
import { LAST_ORDER } from './order-form';
import { OrderView } from './order-view';
import { WhatsAppButton } from './whatsapp-button';

/** Détail de la commande qui vient d'être passée, gardé dans cet onglet seulement. WhatsApp s'ouvre une fois, tout seul. */
export function LastOrder({ number }: { number: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    let saved: (Order & { toSend?: boolean }) | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(LAST_ORDER) ?? 'null'); } catch {}
    if (saved?.number !== number) return;
    setOrder(saved);
    if (!saved.toSend) return;
    const found = saved;
    const timer = setTimeout(() => {
      // Une seule fois : revenir en arrière doit réafficher cette page.
      sessionStorage.setItem(LAST_ORDER, JSON.stringify({ ...found, toSend: false }));
      window.location.assign(whatsappLink(orderMessage(found)));
    }, 1500);
    return () => clearTimeout(timer);
  }, [number]);
  return (
    <>
      <div className="mt-7"><WhatsAppButton text={order ? orderMessage(order) : `Bonjour ${site.name}, je viens de passer la commande ${number}.`} label="Continuer sur WhatsApp" className="btn-sun w-full sm:w-auto" /></div>
      <div className="mt-8">{order ? <OrderView order={order} /> : <p className="rounded-2xl bg-mist px-6 py-5">Numéro de commande : <strong className="font-display">{number}</strong></p>}</div>
    </>
  );
}
