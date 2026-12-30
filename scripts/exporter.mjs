// Prépare produits, guides et photos de cet ordinateur pour le site en ligne. Commandes et comptes ne sont pas inclus.
// La base doit tourner : lancez « npm run dev » dans un autre terminal.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import pg from 'pg';

const TABLES = ['categories', 'products', 'posts'];
const client = new pg.Client(process.env.DATABASE_URL ?? 'postgres://dabakh:dabakh@localhost:5433/dabakh');
await client.connect().catch(() => {
  console.error('La base ne répond pas. Lancez « npm run dev » dans un autre terminal, puis recommencez.');
  process.exit(1);
});

const quote = (text) => client.escapeLiteral(text);
const one = async (sql) => Object.values((await client.query(sql)).rows[0])[0];
const version = await one('SELECT name FROM migrations ORDER BY id DESC LIMIT 1');
const sql = [
  'BEGIN;',
  `DO $$ BEGIN IF (SELECT name FROM migrations ORDER BY id DESC LIMIT 1) <> ${quote(version)} THEN RAISE EXCEPTION 'Versions differentes : mettez a jour le Mac et le serveur, puis recommencez.'; END IF; END $$;`,
  ...TABLES.toReversed().map((table) => `DELETE FROM ${table};`),
];
const counts = {};
for (const table of TABLES) {
  const rows = await one(`SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]')::text FROM ${table} t`);
  counts[table] = JSON.parse(rows).length;
  sql.push(`INSERT INTO ${table} SELECT * FROM jsonb_populate_recordset(NULL::${table}, ${quote(rows)}::jsonb);`);
}
sql.push('COMMIT;');
await client.end();

const work = mkdtempSync(join(tmpdir(), 'dabakh-'));
const uploads = resolve('apps/api/uploads');
if (existsSync(uploads)) cpSync(uploads, join(work, 'uploads'), { recursive: true });
else mkdirSync(join(work, 'uploads'));
writeFileSync(join(work, 'catalogue.sql'), sql.join('\n'));
const file = resolve('dabakh-catalogue.tar.gz');
// COPYFILE_DISABLE : pas de fichiers « ._ » ajoutés par macOS.
execFileSync('tar', ['-czf', file, '-C', work, 'catalogue.sql', 'uploads'], { env: { ...process.env, COPYFILE_DISABLE: '1' } });
rmSync(work, { recursive: true });
console.log(`${counts.products} produits et ${counts.posts} guides prêts : ${file}`);
