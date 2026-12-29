import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PostForm } from '@/components/admin/post-form';
import { adminApi } from '@/lib/admin';
import { getCategories } from '@/lib/server';
import type { Post } from '@/lib/types';

export default async function EditGuide({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [categories, post] = await Promise.all([getCategories(), id === 'nouveau' ? undefined : adminApi<Post>(`/posts/${encodeURIComponent(id)}`)]);
  if (post === null) notFound();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/guides" className="link">Tous les guides</Link>
      <h1 className="mt-3 mb-8 text-3xl sm:text-4xl">{post?.title ?? 'Nouveau guide'}</h1>
      <PostForm post={post} categories={categories} />
    </div>
  );
}
