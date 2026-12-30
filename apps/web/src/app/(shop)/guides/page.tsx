import type { Metadata } from 'next';
import { PostCard } from '@/components/post-card';
import { getPosts } from '@/lib/server';

const description = 'Choisir, vérifier et faire durer vos appareils : nos conseils pratiques.';
export const metadata: Metadata = { title: 'Guides', description, alternates: { canonical: '/guides' } };

export default async function GuidesPage() {
  const posts = await getPosts();
  return (
    <div className="wrap pt-10">
      <h1 className="text-4xl sm:text-5xl">Guides</h1>
      <p className="mt-3 mb-10 max-w-xl text-lg text-muted">{description}</p>
      {posts.length ? (
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{posts.map((post, i) => <PostCard key={post.id} post={post} delay={(i % 3) * 90} level="h2" />)}</div>
      ) : (
        <p className="rounded-2xl bg-mist px-6 py-14 text-center text-muted">Nos premiers guides arrivent bientôt.</p>
      )}
    </div>
  );
}
