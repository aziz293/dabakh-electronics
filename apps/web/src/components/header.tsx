'use client';

import { Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { Category, User } from '@/lib/types';
import { useCart } from './cart';
import { Logo } from './logo';

function SearchForm({ className = '' }: { className?: string }) {
  const q = useSearchParams().get('q') ?? '';
  return (
    <form action="/boutique" role="search" className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
      <input key={q} type="search" name="q" defaultValue={q} maxLength={80} aria-label="Rechercher un produit" placeholder="iPhone, casque, chargeur…" className="field rounded-full! bg-mist! pl-12!" />
    </form>
  );
}

export function Header({ categories, user, guides }: { categories: Category[]; user: User | null; guides: boolean }) {
  const pathname = usePathname();
  const current = useSearchParams().get('category');
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const icon = 'relative grid size-11 place-items-center rounded-full hover:bg-mist';
  const links = [
    ...categories.map((category) => ({ href: `/boutique?category=${category.slug}`, name: category.name, active: pathname === '/boutique' && current === category.slug })),
    { href: '/boutique?promo=1', name: 'Promotions', active: false },
    ...(guides ? [{ href: '/guides', name: 'Guides', active: pathname.startsWith('/guides') }] : []),
  ];

  return (
    <header className="border-b border-line bg-white">
      <div className="wrap flex h-20 items-center gap-4 lg:gap-10">
        <Link href="/" aria-label="Dabakh Electronics, accueil" className="shrink-0"><Logo /></Link>
        <SearchForm className="hidden flex-1 md:block" />
        <nav aria-label="Compte et panier" className="ml-auto flex items-center gap-1">
          <Link href={user ? '/compte' : '/connexion'} className={`${icon} lg:w-auto lg:grid-flow-col lg:gap-2 lg:px-4`}>
            <UserIcon className="size-5.5" aria-hidden />
            <span className="sr-only max-w-32 truncate font-medium lg:not-sr-only">{user ? user.name.split(' ')[0] : 'Se connecter'}</span>
          </Link>
          <Link href="/panier" data-cart aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`} className={icon}>
            <ShoppingBag className="size-5.5" aria-hidden />
            {ready && count > 0 && <span className="absolute top-0 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1 text-xs font-bold text-forest tabular-nums">{count}</span>}
          </Link>
          <button type="button" className={`${icon} lg:hidden`} aria-expanded={open} aria-controls="menu" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOpen(!open)}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </nav>
      </div>
      <div className="wrap pb-3 md:hidden"><SearchForm /></div>
      <nav id="menu" aria-label="Catégories" className={`${open ? 'block' : 'hidden'} border-t border-line lg:block`}>
        <ul className="wrap flex flex-col py-2 lg:flex-row lg:gap-7 lg:py-0">
          {links.map(({ href, name, active }) => (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined} className="relative flex min-h-12 items-center font-medium whitespace-nowrap text-muted transition-colors hover:text-green aria-[current]:text-green after:absolute after:inset-x-0 after:-bottom-px after:h-1 after:origin-left after:scale-x-0 after:rounded-full after:bg-sun after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current]:after:scale-x-100 max-lg:after:hidden">{name}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
