import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ArticleBody } from '@/components/article-body';
import { PostCard, PostVisual } from '@/components/post-card';
import { ProductGrid } from '@/components/product-card';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { date } from '@/lib/format';
import { api, getPosts } from '@/lib/server';
import { site } from '@/lib/site';
import type { Post, Product } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const getPost = cache((slug: string) => api<{ post: Post; products: Product[] }>(`/posts/${encodeURIComponent(slug)}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getPost((await params).slug);
  if (!found) return {};
  const { title, summary, slug, image, publishedAt, updatedAt } = found.post;
  const url = `/guides/${slug}`;
  return {
    title,
    description: summary,
    alternates: { canonical: url },
    openGraph: { siteName: site.name, locale: 'fr_SN', type: 'article', title, description: summary, url, publishedTime: publishedAt ?? undefined, modifiedTime: updatedAt, images: [image ?? '/brand/partage.jpg'] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function GuidePage({ params }: Props) {
  const [found, posts] = await Promise.all([getPost((await params).slug), getPosts()]);
  if (!found) notFound();
  const { post, products } = found;
  const others = posts.filter(({ id }) => id !== post.id).slice(0, 3);
  return (
    <>
      <article className="wrap max-w-3xl! pt-8">
        <Link href="/guides" className="text-muted hover:text-green">Tous les guides</Link>
        <h1 className="mt-4 text-4xl sm:text-5xl">{post.title}</h1>
        <p className="mt-4 text-xl text-muted">{post.summary}</p>
        {post.publishedAt && <p className="mt-3 text-sm text-muted">Publié le <time dateTime={post.publishedAt}>{date(post.publishedAt)}</time></p>}
        <PostVisual post={post} className="mt-8 aspect-[2/1] rounded-2xl" />
        <div className="mt-10"><ArticleBody>{post.body}</ArticleBody></div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-mist p-6">
          <p className="font-display text-lg font-medium">Une question sur votre appareil ?</p>
          <WhatsAppButton text={`Bonjour, j’ai lu votre guide « ${post.title} » et j’ai une question.`} label="Nous écrire sur WhatsApp" />
        </div>
      </article>
      {products.length > 0 && <section className="wrap pt-20"><h2 className="mb-7 text-3xl">Disponibles en boutique</h2><ProductGrid products={products} /></section>}
      {others.length > 0 && <section className="wrap pt-20"><h2 className="mb-7 text-3xl">À lire aussi</h2><div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{others.map((other) => <PostCard key={other.id} post={other} />)}</div></section>}
    </>
  );
}
