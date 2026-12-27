'use client';

import { request } from '@/lib/client';

export function Logout({ className }: { className?: string }) {
  return <button type="button" className={className} onClick={() => request('/auth/logout', { method: 'POST' }).then(() => window.location.assign('/'), (cause: Error) => window.alert(cause.message))}>Se déconnecter</button>;
}
