import type { NextConfig } from 'next';
import { join } from 'node:path';

const api = process.env.API_URL ?? 'http://localhost:4000';

const config: NextConfig = {
  poweredByHeader: false,
  // Seules les photos envoyées depuis l'administration sont redimensionnées.
  images: { localPatterns: [{ pathname: '/api/uploads/**', search: '' }], minimumCacheTTL: 2_592_000 },
  // Photos d'origine jusqu'à 20 Mo, enveloppe du formulaire comprise.
  experimental: { proxyClientMaxBodySize: '21mb' },
  turbopack: { root: join(import.meta.dirname, '../..') },
  // Le navigateur ne parle qu'à Next.js : le cookie de session reste sur le même domaine.
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
};

export default config;
