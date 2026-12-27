import 'server-only';
import { cookies } from 'next/headers';
import { api } from './server';

/** Appel d'une route d'administration avec la session de l'utilisateur. */
export const adminApi = async <T,>(path: string) => api<T>(`/admin${path}`, { headers: { cookie: (await cookies()).toString() } });
