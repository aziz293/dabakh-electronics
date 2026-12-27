import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/admin/nav';
import { Logo } from '@/components/logo';
import { Logout } from '@/components/logout';
import { getUser } from '@/lib/server';

export const metadata: Metadata = { title: 'Administration', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/connexion?retour=/admin');
  if (user.role !== 'admin') redirect('/compte');
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 bg-forest px-4 py-3 text-white lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:px-5 lg:py-7">
        <Link href="/admin" aria-label="Tableau de bord"><Logo dark /></Link>
        <AdminNav />
        <div className="flex items-center gap-x-4 text-sm lg:mt-auto lg:flex-col lg:items-start lg:gap-1 lg:text-base"><Link href="/" className="inline-flex min-h-10 items-center text-white/75 hover:text-sun">Voir la boutique</Link><Logout className="min-h-10 text-white/75 hover:text-sun" /></div>
      </header>
      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</main>
    </div>
  );
}
