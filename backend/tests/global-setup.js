// Runs once before all tests: make sure the test database has
// the latest tables and the seed data, no old shipments, and an empty cache.
import { createCache, waitForCache } from '../src/cache.js';
import { createPool } from '../src/db.js';
import { runMigrations, runSeed } from '../scripts/db-tools.js';
import { testDatabaseUrl, testRedisUrl } from './helpers.js';

export default async function setup() {
  const pool = createPool(testDatabaseUrl());
  try {
    await runMigrations(pool, () => {});
    await runSeed(pool, () => {});
    await pool.query('TRUNCATE shipment_events, shipments RESTART IDENTITY');
  } finally {
    await pool.end();
  }

  // Start every test run with an empty cache.
  if (!testRedisUrl()) throw new Error('Set TEST_REDIS_URL (or REDIS_URL) to run the cache tests.');
  const cache = createCache(testRedisUrl(), { log: () => {} });
  try {
    if (!(await waitForCache(cache)))
      throw new Error(`Redis is not reachable at ${testRedisUrl()}`);
    await cache.clear();
  } finally {
    await cache.close();
  }
}
