import Link from 'next/link';
import { site } from '@/lib/site';
import type { Category } from '@/lib/types';
import { Logo } from './logo';

export function Footer({ categories, guides }: { categories: Category[]; guides: boolean }) {
  const contact = [
    site.phone && { href: `tel:${site.phone.replace(/\s/g, '')}`, text: site.phone },
    site.whatsapp && { href: `https://wa.me/${site.whatsapp}`, text: 'Écrire sur WhatsApp' },
    site.email && { href: `mailto:${site.email}`, text: site.email },
  ].filter((entry) => !!entry);
  const link = 'inline-flex min-h-9 items-center text-white/75 hover:text-sun';
  return (
    <footer className="mt-24 bg-forest text-white">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-xs text-white/75">Téléphones, ordinateurs et accessoires, livrés dans tout le Sénégal.</p>
        </div>
        <nav aria-label="Rayons">
          <h2 className="mb-2 font-medium">Rayons</h2>
          <ul>{categories.map((category) => <li key={category.id}><Link href={`/boutique?category=${category.slug}`} className={link}>{category.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Vos achats">
          <h2 className="mb-2 font-medium">Vos achats</h2>
          <ul>
            <li><Link href="/livraison" className={link}>Livraison et paiement</Link></li>
            {guides && <li><Link href="/guides" className={link}>Guides</Link></li>}
            <li><Link href="/compte" className={link}>Mon compte</Link></li>
          </ul>
        </nav>
        {(contact.length > 0 || site.address) && (
          <div>
            <h2 className="mb-2 font-medium">Contact</h2>
            <ul>{contact.map(({ href, text }) => <li key={href}><a href={href} className={link}>{text}</a></li>)}</ul>
            {site.address && <address className="mt-1 text-white/75 not-italic">{site.address}</address>}
          </div>
        )}
      </div>
      <div className="border-t border-white/12"><p className="wrap py-5 text-sm text-white/60">© {new Date().getFullYear()} {site.name}</p></div>
    </footer>
  );
}
