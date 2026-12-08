// seed.js: run with "npm run db:seed"
// Loads fictional hubs and price bands. Safe to run more than once.
// Afterwards it empties the Redis cache, so visitors see the new data
// straight away instead of an old cached copy.
import { createCache, waitForCache } from '../src/cache.js';
import { createPool } from '../src/db.js';
import { runSeed } from './db-tools.js';

const pool = createPool(process.env.DATABASE_URL);
const cache = createCache(process.env.REDIS_URL, { log: () => {} });
try {
  await runSeed(pool);
  if (cache.enabled && (await waitForCache(cache))) {
    console.log(`cache cleared: ${await cache.clear()} key(s)`);
  } else if (cache.enabled) {
    console.log('cache not reachable, skipped clearing (entries expire on their own)');
  }
} catch (err) {
  console.error(`seed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
  await cache.close();
}
