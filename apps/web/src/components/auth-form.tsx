'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import type { User } from '@/lib/types';
import { Field, FormError } from './field';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const wanted = useSearchParams().get('retour') ?? '';
  // Chemins internes uniquement, pour ne jamais rediriger vers un autre site.
  const back = /^\/(?![/\\])/.test(wanted) ? wanted : '';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  const suffix = back ? `?retour=${encodeURIComponent(back)}` : '';

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value !== ''));
    setBusy(true);
    setError('');
    try {
      const { user } = await request<{ user: User }>(`/auth/${mode}`, { method: 'POST', body });
      // Chargement complet : l'en-tête doit refléter la nouvelle session.
      window.location.assign(back || (user.role === 'admin' ? '/admin' : '/compte'));
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="wrap max-w-lg! pt-12">
      <h1 className="text-4xl">{register ? 'Créer un compte' : 'Se connecter'}</h1>
      <p className="mt-3 mb-8 text-muted">{register ? 'Retrouvez vos commandes et commandez plus vite.' : 'Retrouvez l’historique de vos commandes.'}</p>
      <form onSubmit={submit} className="space-y-4">
        {register && <Field label="Nom complet" name="name" autoComplete="name" required minLength={2} maxLength={80} />}
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" required />
        {register && <Field label="Téléphone (facultatif)" name="phone" type="tel" autoComplete="tel" placeholder="77 123 45 67" maxLength={25} />}
        <Field label="Mot de passe" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} hint={register ? '8 caractères minimum.' : undefined} required minLength={register ? 8 : undefined} maxLength={128} />
        <FormError message={error} />
        <button type="submit" disabled={busy} className="btn-green w-full">{register ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <p className="mt-6 text-center">{register ? 'Déjà un compte ? ' : 'Pas encore de compte ? '}<Link href={(register ? '/connexion' : '/inscription') + suffix} className="link">{register ? 'Se connecter' : 'Créer un compte'}</Link></p>
    </div>
  );
}
