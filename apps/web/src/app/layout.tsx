import '@fontsource-variable/outfit';
import '@fontsource-variable/hanken-grotesk';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Dabakh Electronics : téléphones, ordinateurs et accessoires', template: '%s | Dabakh Electronics' },
  description: 'Téléphones, ordinateurs, tablettes, audio et accessoires, livrés à Dakar et dans tout le Sénégal. Paiement par Wave, Orange Money ou sur place.',
  openGraph: { siteName: site.name, locale: 'fr_SN', type: 'website', images: ['/brand/icone.png'] },
};

export const viewport: Viewport = { themeColor: '#06382a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
