import type { MetadataRoute } from 'next';
import { api, getCategories } from '@/lib/server';
import { site } from '@/lib/site';
import type { ProductPage } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls = ['/', '/boutique', '/livraison', '/suivi', ...(await getCategories()).map(({ slug }) => `/boutique?category=${slug}`)];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const found = await api<ProductPage>(`/products?limit=48&page=${page}`);
    if (!found) break;
    pages = found.pages;
    urls.push(...found.items.map(({ slug }) => `/produit/${slug}`));
  }
  return urls.map((path) => ({ url: site.url + path }));
}
