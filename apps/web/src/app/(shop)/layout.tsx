import { Suspense } from 'react';
import { CartProvider } from '@/components/cart';
import { CompareProvider } from '@/components/compare';
import { Footer } from '@/components/footer';
import { Header } from '@/components/header';
import { getCategories, getPosts, getUser } from '@/lib/server';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, user, posts] = await Promise.all([getCategories(), getUser(), getPosts()]);
  const guides = posts.length > 0;
  return (
    <CartProvider>
      <CompareProvider>
      <a href="#contenu" className="sr-only z-50 rounded-full bg-sun px-5 py-3 font-medium focus:not-sr-only focus:absolute focus:top-3 focus:left-3">Aller au contenu</a>
      <Suspense><Header categories={categories} user={user} guides={guides} /></Suspense>
      <main id="contenu" className="min-h-[60vh]">{children}</main>
      <Footer categories={categories} guides={guides} />
      </CompareProvider>
    </CartProvider>
  );
}
