import { Truck, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { AddToCart } from '@/components/add-to-cart';
import { CompareToggle } from '@/components/compare';
import { Gallery } from '@/components/gallery';
import { ProductGrid } from '@/components/product-card';
import { SpecSheet } from '@/components/spec-sheet';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { CONDITION, discount, money, terms, warranty } from '@/lib/format';
import { api } from '@/lib/server';
import { site } from '@/lib/site';
import type { ProductSheet, Zone } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => api<ProductSheet>(`/products/${encodeURIComponent(slug)}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return { title: 'Produit introuvable' };
  const { name, description, price, oldPrice, images, slug } = found.product;
  const offer = [money(price), terms(found.product)].filter(Boolean).join(', ');
  const summary = `${offer}. ${description.length > 130 ? `${description.slice(0, 130).replace(/\s+\S*$/, '')}…` : description}`;
  // Le paramètre change avec le prix, l'état, la garantie ou la photo : les applications redemandent alors l'image.
  const version = encodeURIComponent([price, oldPrice ?? '', images[0]?.slice(-12) ?? '', found.product.condition ?? '', found.product.warrantyMonths ?? ''].join('-'));
  return {
    title: name,
    description: summary,
    alternates: { canonical: `/produit/${slug}` },
    openGraph: { siteName: site.name, locale: 'fr_SN', type: 'website', title: name, description: summary, url: `/produit/${slug}`, images: [{ url: `/partage/${slug}?v=${version}`, width: 1200, height: 630, type: 'image/jpeg', alt: name }] },
    twitter: { card: 'summary_large_image' },
  };
}

const SCHEMA = { new: 'https://schema.org/NewCondition', refurbished: 'https://schema.org/RefurbishedCondition', used: 'https://schema.org/UsedCondition' };

export default async function ProductDetail({ params }: Props) {
  const [found, zones] = await Promise.all([load((await params).slug), api<Zone[]>('/delivery-zones')]);
  if (!found) notFound();
  const { product, sheet, related } = found;
  const cheapest = Math.min(...(zones ?? []).map(({ fee }) => fee));
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, description: product.description, brand: { '@type': 'Brand', name: product.brand },
    image: product.images.map((image) => new URL(image, site.url).href),
    offers: { '@type': 'Offer', price: product.price, priceCurrency: 'XOF', ...(product.condition && { itemCondition: SCHEMA[product.condition] }), availability: `https://schema.org/${product.stock ? 'InStock' : 'OutOfStock'}`, url: `${site.url}/produit/${product.slug}` },
  };

  return (
    <div className="wrap pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Fil d’Ariane" className="mb-5 text-muted">
        <Link href="/boutique" className="hover:text-green">Boutique</Link> / <Link href={`/boutique?category=${product.category.slug}`} className="hover:text-green">{product.category.name}</Link>
      </nav>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-16">
        <Gallery product={product} />
        <div className="lg:pt-4">
          <p className="font-medium text-green">{product.brand}</p>
          <h1 className="mt-1 text-4xl sm:text-5xl">{product.name}</h1>
          <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-display">
            <p className="text-3xl font-semibold tracking-tight">{money(product.price)}</p>
            {product.oldPrice && <><s className="text-lg text-muted">{money(product.oldPrice)}</s><span className="rounded-full bg-forest px-2.5 py-0.5 text-sun">−{discount(product.price, product.oldPrice)} %</span></>}
          </div>
          {(product.condition || product.warrantyMonths !== null) && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {product.condition && <li className="rounded-full bg-mist px-4 py-1.5 font-medium text-green">{CONDITION[product.condition]}</li>}
              {product.warrantyMonths !== null && <li className="rounded-full bg-mist px-4 py-1.5 font-medium text-green">{warranty(product.warrantyMonths)}</li>}
            </ul>
          )}
          <p className="mt-6 max-w-prose text-lg leading-relaxed whitespace-pre-line text-ink/85">{product.description}</p>
          {product.stock > 0 && <p className={`mt-6 mb-3 font-medium ${product.stock <= 3 ? 'text-alert' : 'text-green'}`}>{product.stock <= 3 ? `Plus que ${product.stock} en stock` : 'En stock'}</p>}
          <div className={product.stock ? '' : 'mt-6'}><AddToCart product={{ id: product.id, name: product.name, stock: product.stock }} /></div>
          <div className="mt-3 flex flex-wrap gap-3"><CompareToggle item={{ slug: product.slug, name: product.name, category: product.category.slug }} /><WhatsAppButton text={`Bonjour ${site.name}, j’ai une question sur : ${product.name}\n${site.url}/produit/${product.slug}`} label="Une question ?" className="btn-line flex-1" /></div>
          <ul className="mt-7 space-y-3 border-t border-line pt-6">
            {Number.isFinite(cheapest) && <li className="flex gap-3"><Truck className="size-5.5 shrink-0 text-green" aria-hidden /><span>Livraison à partir de {money(cheapest)}. <Link href="/livraison" className="link">Voir les tarifs</Link></span></li>}
            <li className="flex gap-3"><Wallet className="size-5.5 shrink-0 text-green" aria-hidden />Paiement avant la livraison ou sur place, à convenir sur WhatsApp</li>
          </ul>
        </div>
      </div>
      {sheet.length > 0 && <SpecSheet slug={product.slug} sheet={sheet} />}
      {related.length > 0 && <section className="mt-20"><h2 className="mb-7 text-3xl">Dans le même rayon</h2><ProductGrid products={related} /></section>}
    </div>
  );
}
