import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { getUser } from '@/lib/server';

export const metadata: Metadata = { title: 'Créer un compte' };

export default async function Page() {
  if (await getUser()) redirect('/compte');
  return <AuthForm mode="register" />;
}
