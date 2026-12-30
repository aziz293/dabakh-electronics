'use client';

import { Check, X } from 'lucide-react';
import Link from 'next/link';
import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { request } from '@/lib/client';
import { colorOf, inColor } from '@/lib/colors';
import type { Product } from '@/lib/types';

export interface CartLine { id: string; colorId?: string; quantity: number }
export type CartItem = Pick<Product, 'id' | 'name' | 'stock'> & { colorId?: string };
const same = (a: Pick<CartLine, 'id' | 'colorId'>, b: Pick<CartLine, 'id' | 'colorId'>) => a.id === b.id && a.colorId === b.colorId;
interface Cart {
  /** Faux tant que le panier enregistré n'a pas été lu. */
  ready: boolean;
  lines: CartLine[];
  count: number;
  add: (item: CartItem, quantity: number) => void;
  setQuantity: (line: Pick<CartLine, 'id' | 'colorId'>, quantity: number) => void;
  replace: (lines: CartLine[]) => void;
}

export const MAX_QUANTITY = 20;
const KEY = 'dabakh.panier';
const CartContext = createContext<Cart | null>(null);

function read(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((line) => typeof line?.id === 'string' && Number.isInteger(line.quantity) && line.quantity > 0 && ['string', 'undefined'].includes(typeof line.colorId));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const load = () => setLines(read());
    load();
    setReady(true);
    // Garde les onglets synchronisés.
    const onStorage = (event: StorageEvent) => event.key === KEY && load();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const replace = useCallback((next: CartLine[]) => {
    setLines(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, []);

  const cart = useMemo<Cart>(() => ({
    ready,
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    replace,
    setQuantity: (item, quantity) => replace(quantity > 0 ? lines.map((line) => (same(line, item) ? { ...line, quantity } : line)) : lines.filter((line) => !same(line, item))),
    add: ({ id, colorId, name, stock }, quantity) => {
      const item = { id, colorId };
      const current = lines.find((line) => same(line, item))?.quantity ?? 0;
      const next = Math.min(current + quantity, stock, MAX_QUANTITY);
      if (next === current) return setNotice(`Quantité maximale déjà dans le panier : ${name}`);
      replace(current ? lines.map((line) => (same(line, item) ? { ...item, quantity: next } : line)) : [...lines, { ...item, quantity: next }]);
      setNotice(`Ajouté au panier : ${name}`);
    },
  }), [lines, ready, replace]);

  return (
    <CartContext value={cart}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:justify-end">
        {notice && (
          <div className="rise pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-forest py-3 pr-2 pl-4 text-white shadow-xl shadow-forest/25">
            <Check className="size-5 shrink-0 text-sun" aria-hidden />
            <p className="min-w-0 flex-1 text-sm">{notice}</p>
            <Link href="/panier" onClick={() => setNotice(null)} className="shrink-0 font-display text-sm font-medium text-sun hover:text-sun-soft">Voir le panier</Link>
            <button type="button" onClick={() => setNotice(null)} aria-label="Fermer" className="grid size-10 place-items-center rounded-full hover:bg-white/10"><X className="size-4" /></button>
          </div>
        )}
      </div>
    </CartContext>
  );
}

export function useCart() {
  const cart = use(CartContext);
  if (!cart) throw new Error('useCart doit être utilisé dans CartProvider');
  return cart;
}

/** Panier avec prix et stocks à jour. Les quantités impossibles sont corrigées et signalées. */
export function useCartDetails() {
  const { ready, lines, replace } = useCart();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState('');
  const [changes, setChanges] = useState<string[]>([]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let stale = false;
    const saved = read();
    if (!saved.length) { setProducts([]); return; }
    setError('');
    request<Product[]>(`/products/by-ids?ids=${[...new Set(saved.map((line) => line.id))].join(',')}`)
      .then((found) => {
        if (stale) return;
        const messages: string[] = [];
        const next = saved.flatMap((line) => {
          const base = found.find(({ id }) => id === line.id);
          const color = base && colorOf(base, line.colorId);
          if (base?.colors.length && !color) { messages.push(`${base.name} : choisissez à nouveau la couleur, l’article a été retiré.`); return []; }
          const product = base && inColor(base, color);
          if (!product) { messages.push('Un article qui n’est plus en vente a été retiré.'); return []; }
          if (!product.stock) { messages.push(`${product.name} est en rupture : article retiré.`); return []; }
          const max = Math.min(product.stock, MAX_QUANTITY);
          if (line.quantity > max) messages.push(`${product.name} : quantité ramenée à ${max}, le stock restant.`);
          return [{ ...line, colorId: color?.id, quantity: Math.min(line.quantity, max) }];
        });
        setProducts(found);
        if (messages.length) { setChanges(messages); replace(next); }
      })
      .catch((cause: Error) => !stale && setError(cause.message));
    return () => { stale = true; };
  }, [ready, replace, version]);

  const items = lines.flatMap((line) => {
    const product = products?.find(({ id }) => id === line.id);
    const color = product && colorOf(product, line.colorId);
    return product && (color || !product.colors.length) ? [{ product: inColor(product, color), colorId: color?.id, quantity: line.quantity }] : [];
  });
  return {
    items,
    changes,
    error,
    loading: !error && products === null,
    subtotal: items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0),
    refresh: useCallback(() => setVersion((n) => n + 1), []),
  };
}
