import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Device } from '@/components/device';
import { Hero } from '@/components/hero';
import { PostCard } from '@/components/post-card';
import { ProductGrid } from '@/components/product-card';
import { Reveal } from '@/components/reveal';
import { money } from '@/lib/format';
import { api, getCategories, getPosts } from '@/lib/server';
import type { ProductPage, Zone } from '@/lib/types';

const CATEGORY_COLOR: Record<string, string> = {
  phone: '#6C8FE0', laptop: '#A9BCD0', tablet: '#E08A9B', headphones: '#23272B', watch: '#7C8F6A', tv: '#1E6F8F', charger: '#F4F6F7',
};

function Heading({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <Reveal className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      <Link href={href} className="group inline-flex min-h-11 items-center gap-1.5 font-medium text-green hover:text-forest">{more}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
    </Reveal>
  );
}

export default async function Home() {
  const [categories, featured, promos, zones, posts] = await Promise.all([
    getCategories(),
    api<ProductPage>('/products?featured=1&available=1&limit=12'),
    api<ProductPage>('/products?promo=1&available=1&limit=4'),
    api<Zone[]>('/delivery-zones'),
    getPosts(),
  ]);
  const picks = featured?.items ?? [];
  const shown = new Set(promos?.items.map(({ id }) => id));
  const others = picks.filter(({ id }) => !shown.has(id)).slice(0, 8);
  // Des rangées complètes de quatre.
  const selection = others.length > 4 && others.length < 8 ? others.slice(0, 4) : others;

  return (
    <>
      <Hero products={picks.slice(0, 8)} />

      <section className="wrap pt-16" aria-labelledby="rayons">
        <h2 id="rayons" className="mb-7 text-3xl sm:text-4xl">Que cherchez-vous ?</h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-6 lg:grid-cols-12">
          {categories.map((category, i) => (
            <Reveal as="li" key={category.id} delay={(i < 2 ? i : i - 2) * 70} className={i < 2 ? 'md:col-span-3 lg:col-span-6' : i === categories.length - 1 && categories.length % 2 ? 'max-md:col-span-2 md:col-span-2 lg:col-span-2 lg:last:col-span-4' : 'md:col-span-2'}>
              <Link href={`/boutique?category=${category.slug}`} className={`wake group flex h-full overflow-hidden rounded-2xl bg-mist transition-colors hover:bg-[#dfeae4] ${i < 2 ? 'flex-col justify-between lg:min-h-56 lg:flex-row' : 'flex-col justify-between'}`}>
                <span className="p-4 sm:p-5">
                  <span className={`block font-display font-semibold tracking-tight ${i < 2 ? 'text-xl sm:text-3xl' : 'text-lg leading-tight'}`}>{category.name}</span>
                  <span className="mt-1 block text-sm text-muted">{category.count} article{category.count > 1 ? 's' : ''}</span>
                </span>
                <Device kind={category.illustration} color={CATEGORY_COLOR[category.illustration] ?? '#6C8FE0'} className={`self-end p-3 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:scale-105 ${i < 2 ? 'w-36 sm:w-44 lg:w-60' : 'w-28 sm:w-32'}`} />
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {!!promos?.items.length && (
        <section className="wrap pt-20">
          <Heading title="En promotion" href="/boutique?promo=1" more="Toutes les promotions" />
          <ProductGrid products={promos.items} />
        </section>
      )}

      {!!zones?.length && (
        <section className="mt-20 bg-sun text-forest" aria-labelledby="livraison">
          <div className="wrap grid gap-8 py-12 lg:grid-cols-[1fr_1.5fr] lg:items-center">
            <div>
              <h2 id="livraison" className="text-3xl sm:text-4xl">La livraison, sans surprise</h2>
              <p className="mt-3 max-w-sm">Le tarif dépend de votre zone. Vous convenez du paiement et de la livraison avec nous, sur WhatsApp.</p>
            </div>
            <dl className="divide-y divide-forest/20">
              {zones.map((zone, i) => (
                <Reveal key={zone.id} delay={i * 110} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3.5">
                  <dt className="font-display text-lg font-medium">{zone.name}</dt>
                  <dd className="flex gap-6 tabular-nums"><span>{zone.delay}</span><strong className="min-w-28 text-right font-display font-semibold">{money(zone.fee)}</strong></dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>
      )}

      {selection.length > 0 && (
        <section className="wrap pt-20">
          <Heading title="Nos produits vedettes" href="/boutique" more="Toute la boutique" />
          <ProductGrid products={selection} />
        </section>
      )}

      {posts.length > 0 && (
        <section className="wrap pt-20">
          <Heading title="Bien choisir, bien utiliser" href="/guides" more="Tous les guides" />
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{posts.slice(0, 3).map((post, i) => <PostCard key={post.id} post={post} delay={i * 90} />)}</div>
        </section>
      )}
    </>
  );
}
