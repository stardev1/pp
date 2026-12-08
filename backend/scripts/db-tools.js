// db-tools.js
// Small helpers to run the SQL files in database/migrations and database/seed.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DATABASE_DIR = path.resolve(here, '../../database');

// Any number works; both scripts just need to agree on it.
const MIGRATION_LOCK_ID = 80808;

export async function runMigrations(pool, log = console.log) {
  const client = await pool.connect();
  try {
    // An advisory lock stops two deploys from migrating at the same time.
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

    const dir = path.join(DATABASE_DIR, 'migrations');
    const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.name));

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await readFile(path.join(dir, file), 'utf8');
      // Each file runs in a transaction: it fully succeeds or changes nothing.
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${err.message}`, { cause: err });
      }
      log(`applied ${file}`);
      count += 1;
    }
    log(count === 0 ? 'database is up to date' : `${count} migration(s) applied`);
    return count;
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]).catch(() => {});
    client.release();
  }
}

export async function runSeed(pool, log = console.log) {
  const sql = await readFile(path.join(DATABASE_DIR, 'seed', 'seed.sql'), 'utf8');
  await pool.query(sql);
  const { rows } = await pool.query(
    'SELECT (SELECT count(*) FROM hubs)::int AS hubs, (SELECT count(*) FROM rate_bands)::int AS bands',
  );
  log(`seed complete: ${rows[0].hubs} hubs, ${rows[0].bands} price bands`);
}
