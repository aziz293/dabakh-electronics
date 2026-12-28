import { Truck, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { AddToCart } from '@/components/add-to-cart';
import { Gallery } from '@/components/gallery';
import { ProductGrid } from '@/components/product-card';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { discount, money } from '@/lib/format';
import { api } from '@/lib/server';
import { site } from '@/lib/site';
import type { Product, Zone } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => api<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(slug)}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return { title: 'Produit introuvable' };
  const { name, description, images } = found.product;
  return { title: name, description: description.slice(0, 160), openGraph: { title: name, images: images.length ? images : ['/brand/icone.png'] } };
}

export default async function ProductDetail({ params }: Props) {
  const [found, zones] = await Promise.all([load((await params).slug), api<Zone[]>('/delivery-zones')]);
  if (!found) notFound();
  const { product, related } = found;
  const cheapest = Math.min(...(zones ?? []).filter(({ pickup }) => !pickup).map(({ fee }) => fee));
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, description: product.description, brand: { '@type': 'Brand', name: product.brand },
    image: product.images.map((image) => new URL(image, site.url).href),
    offers: { '@type': 'Offer', price: product.price, priceCurrency: 'XOF', availability: `https://schema.org/${product.stock ? 'InStock' : 'OutOfStock'}`, url: `${site.url}/produit/${product.slug}` },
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
          <p className="mt-6 max-w-prose text-lg leading-relaxed whitespace-pre-line text-ink/85">{product.description}</p>
          {product.stock > 0 && <p className={`mt-6 mb-3 font-medium ${product.stock <= 3 ? 'text-alert' : 'text-green'}`}>{product.stock <= 3 ? `Plus que ${product.stock} en stock` : 'En stock'}</p>}
          <div className={product.stock ? '' : 'mt-6'}><AddToCart product={{ id: product.id, name: product.name, stock: product.stock }} /></div>
          <WhatsAppButton text={`Bonjour ${site.name}, j’ai une question sur : ${product.name}\n${site.url}/produit/${product.slug}`} label="Poser une question sur WhatsApp" className="btn-line mt-3 w-full" />
          <ul className="mt-7 space-y-3 border-t border-line pt-6">
            {Number.isFinite(cheapest) && <li className="flex gap-3"><Truck className="size-5.5 shrink-0 text-green" aria-hidden /><span>Livraison à partir de {money(cheapest)}. <Link href="/livraison" className="link">Voir les tarifs</Link></span></li>}
            <li className="flex gap-3"><Wallet className="size-5.5 shrink-0 text-green" aria-hidden />Paiement d’avance par Wave ou Orange Money, ou sur place au retrait</li>
          </ul>
        </div>
      </div>
      {product.specs.length > 0 && (
        <section className="mt-16 max-w-3xl">
          <h2 className="mb-4 text-3xl">Caractéristiques</h2>
          <dl className="divide-y divide-line border-y border-line">
            {product.specs.map(({ label, value }) => <div key={label} className="grid grid-cols-[minmax(7rem,1fr)_2fr] gap-4 py-3.5"><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
          </dl>
        </section>
      )}
      {related.length > 0 && <section className="mt-20"><h2 className="mb-7 text-3xl">Dans le même rayon</h2><ProductGrid products={related} /></section>}
    </div>
  );
}
