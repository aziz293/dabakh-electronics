import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import type { Category, PostCard, User } from './types';

export const API = process.env.API_URL ?? 'http://localhost:4000';

/** Appel de l'API depuis le serveur Next.js. Renvoie null pour une ressource absente ou une requête invalide. */
export async function api<T>(path: string, init?: RequestInit): Promise<T | null> {
  const response = await fetch(`${API}/api${path}`, { cache: 'no-store', ...init }).catch((cause: Error) => {
    throw new Error(`L’API ne répond pas sur ${API}. Lancez « npm run dev » à la racine du projet et vérifiez les lignes [db] et [api] du terminal.`, { cause });
  });
  if ([400, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error(`API ${response.status} : ${path}`);
  return response.json();
}

export const getCategories = cache(async () => (await api<Category[]>('/categories')) ?? []);

/** Guides publiés, du plus récent au plus ancien. */
export const getPosts = cache(async () => (await api<PostCard[]>('/posts')) ?? []);

export const getUser = cache(async () => {
  const cookie = (await cookies()).toString();
  if (!cookie) return null;
  return (await api<{ user: User | null }>('/auth/me', { headers: { cookie } }))?.user ?? null;
});
