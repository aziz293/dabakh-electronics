'use client';

import { BookOpen, ClipboardList, LayoutDashboard, Package } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/admin', name: 'Vue d’ensemble', icon: LayoutDashboard },
  { href: '/admin/commandes', name: 'Commandes', icon: ClipboardList },
  { href: '/admin/produits', name: 'Produits', icon: Package },
  { href: '/admin/guides', name: 'Guides', icon: BookOpen },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Administration" className="flex gap-1 max-lg:order-last max-lg:mt-3 max-lg:w-full max-lg:overflow-x-auto lg:mt-10 lg:flex-col">
      {links.map(({ href, name, icon: Icon }) => {
        const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className="flex min-h-11 items-center gap-3 rounded-full px-4 whitespace-nowrap text-white/80 hover:bg-white/8 aria-[current]:bg-sun aria-[current]:font-medium aria-[current]:text-forest"><Icon className="size-5 max-sm:hidden" aria-hidden />{name}</Link>;
      })}
    </nav>
  );
}
