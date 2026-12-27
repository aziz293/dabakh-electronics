import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

if (existsSync('.env')) process.loadEnvFile('.env');

const production = process.env.NODE_ENV === 'production';

function value(name: string, devDefault: string): string {
  const found = process.env[name];
  if (found) return found;
  if (production) throw new Error(`Variable d'environnement manquante : ${name}`);
  return devDefault;
}

export const env = {
  production,
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: value('DATABASE_URL', 'postgres://dabakh:dabakh@localhost:5433/dabakh'),
  jwtSecret: value('JWT_SECRET', 'secret-de-developpement-uniquement'),
  adminEmail: value('ADMIN_EMAIL', 'admin@dabakh.local').toLowerCase(),
  adminPassword: value('ADMIN_PASSWORD', 'dabakh-admin'),
  seedDemo: process.env.SEED_DEMO ? process.env.SEED_DEMO === 'true' : !production,
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
  uploadDir: resolve(process.env.UPLOAD_DIR ?? 'uploads'),
};
