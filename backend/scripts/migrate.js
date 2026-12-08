// migrate.js: run with "npm run db:migrate"
// Exit code 0 means success. Any other code means the migration failed,
// which makes the pipeline (or deploy script) stop.
import { createPool } from '../src/db.js';
import { runMigrations } from './db-tools.js';

const pool = createPool(process.env.DATABASE_URL);
try {
  await runMigrations(pool);
} catch (err) {
  console.error(`migrate: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
