// Démarre un PostgreSQL local pour le développement (données dans .data/).
// Si DATABASE_URL est définie dans l'environnement, on suppose que la base existe déjà.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.DATABASE_URL) {
  console.log('DATABASE_URL définie : base externe utilisée.');
  setInterval(() => {}, 1 << 30);
} else {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const databaseDir = join(dirname(fileURLToPath(import.meta.url)), '..', '.data', 'postgres');
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: 'dabakh',
    password: 'dabakh',
    port: Number(process.env.DEV_DB_PORT ?? 5433),
    persistent: true,
    createPostgresUser: process.getuid?.() === 0,
    // Encodage fixé pour que les accents fonctionnent aussi sous Windows.
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
  });
  const first = !existsSync(join(databaseDir, 'PG_VERSION'));
  if (first) await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = 'dabakh'");
  await client.end();
  if (!rowCount) await pg.createDatabase('dabakh');
  console.log('PostgreSQL prêt sur le port', process.env.DEV_DB_PORT ?? 5433);
  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
