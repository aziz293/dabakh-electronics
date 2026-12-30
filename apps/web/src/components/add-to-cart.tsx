'use client';

import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { flyToCart } from '@/lib/motion';
import { type CartItem, MAX_QUANTITY, useCart } from './cart';

export function QuickAdd({ product }: { product: CartItem }) {
  const { add } = useCart();
  if (!product.stock) return null;
  return (
    <button type="button" onClick={(event) => { if (add(product, 1)) flyToCart(event.currentTarget); }} aria-label={`Ajouter ${product.name} au panier`} className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-sun sm:size-11 text-forest transition hover:bg-forest hover:text-sun active:scale-90">
      <Plus className="size-5" strokeWidth={2.5} />
    </button>
  );
}

export function Quantity({ value, max, onChange, label }: { value: number; max: number; onChange: (value: number) => void; label: string }) {
  const button = 'grid size-11 place-items-center rounded-full hover:bg-mist disabled:opacity-35';
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-full border border-line bg-white">
      <button type="button" className={button} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="Diminuer"><Minus className="size-4" /></button>
      <span className="w-7 text-center font-medium tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Augmenter"><Plus className="size-4" /></button>
    </div>
  );
}

export function AddToCart({ product }: { product: CartItem }) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  if (!product.stock) return <button type="button" disabled className="btn-green w-full">En rupture de stock</button>;
  return (
    <div className="flex flex-wrap gap-3">
      <Quantity value={quantity} max={Math.min(product.stock, MAX_QUANTITY)} onChange={setQuantity} label="Quantité" />
      <button type="button" onClick={(event) => { if (add(product, quantity)) flyToCart(event.currentTarget); }} className="btn-sun flex-1"><ShoppingBag className="size-5" aria-hidden />Ajouter au panier</button>
    </div>
  );
}
