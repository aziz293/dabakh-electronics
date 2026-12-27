import Link from 'next/link';

export default function NotFound() {
  return <div className="wrap max-w-2xl! py-24 text-center"><h1 className="text-4xl sm:text-5xl">Cette page n’existe pas</h1><p className="mt-4 mb-8 text-lg text-muted">L’article a peut-être été retiré de la vente, ou l’adresse contient une erreur.</p><Link href="/boutique" className="btn-green">Voir la boutique</Link></div>;
}
