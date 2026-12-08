// db.js
// A "pool" keeps a few database connections open and shares them
// between requests, which is faster than connecting every time.
import pg from 'pg';

export function createPool(databaseUrl) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
  }
  return new pg.Pool({
    connectionString: databaseUrl,
    max: 10,
    connectionTimeoutMillis: 3000,
  });
}
