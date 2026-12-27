'use client';

export default function ErrorPage() {
  return <main className="wrap max-w-2xl! py-24 text-center"><h1 className="text-4xl">La boutique ne répond pas</h1><p className="mt-4 mb-8 text-lg text-muted">Le problème vient de nous. Réessayez dans un instant.</p><button type="button" onClick={() => window.location.reload()} className="btn-green">Réessayer</button></main>;
}
