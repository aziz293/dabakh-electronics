import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PostVisual } from '@/components/post-card';
import { adminApi } from '@/lib/admin';
import { date } from '@/lib/format';
import type { PostCard } from '@/lib/types';

export const metadata: Metadata = { title: 'Guides' };

export default async function AdminGuidesPage() {
  const posts = (await adminApi<PostCard[]>('/posts')) ?? [];
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl sm:text-4xl">Guides</h1><Link href="/admin/guides/nouveau" className="btn-sun"><Plus className="size-5" aria-hidden />Écrire un guide</Link></div>
      <p className="mb-6 max-w-2xl text-muted">Un brouillon n’est visible qu’ici. Ouvrez-le pour le relire, le corriger et le publier.</p>
      <ul className="divide-y divide-line border-y border-line">
        {posts.map((post) => (
          <li key={post.id}>
            <Link href={`/admin/guides/${post.id}`} className="flex items-center gap-4 py-3 hover:text-green">
              <PostVisual post={post} className="h-14 w-20 shrink-0 rounded-lg" />
              <span className="min-w-0 flex-1 font-medium">{post.title}<span className="block text-sm font-normal text-muted">{post.publishedAt ? `Publié le ${date(post.publishedAt)}` : 'Brouillon'}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!posts.length && <p className="rounded-2xl bg-mist px-6 py-10 text-center text-muted">Aucun guide pour le moment.</p>}
    </>
  );
}
