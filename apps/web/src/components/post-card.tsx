import Image from 'next/image';
import Link from 'next/link';
import type { PostCard as Post } from '@/lib/types';
import { Device } from './device';
import { Reveal } from './reveal';

const COLORS = ['#6C8FE0', '#E08A9B', '#7C8F6A', '#C9803A', '#8A74C9', '#1E6F8F'];

export function PostVisual({ post, className = '' }: { post: Pick<Post, 'slug' | 'image' | 'illustration'>; className?: string }) {
  // Une couleur stable par guide, pour distinguer ceux qui ont la même illustration.
  const color = COLORS[[...post.slug].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % COLORS.length];
  return (
    <div className={`wake relative flex items-center justify-center overflow-hidden ${className}`} style={{ background: `color-mix(in oklab, ${color} 22%, #e9f0ec)` }}>
      {post.image
        ? <Image src={post.image} alt="" fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-104" />
        : <Device kind={post.illustration} color={color} className="h-full py-[6%] transition-transform duration-500 group-hover:-translate-y-1.5" />}
    </div>
  );
}

export function PostCard({ post, delay, level: Heading = 'h3' }: { post: Post; delay?: number; level?: 'h2' | 'h3' }) {
  return (
    <Reveal delay={delay}>
    <article className="group relative">
      <PostVisual post={post} className="aspect-[3/2] rounded-2xl" />
      <Heading className="mt-4 text-xl group-hover:text-green"><Link href={`/guides/${post.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">{post.title}</Link></Heading>
      <p className="mt-1.5 text-muted">{post.summary}</p>
    </article>
    </Reveal>
  );
}
