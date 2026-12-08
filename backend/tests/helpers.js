// Shared test helpers.
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { createCache } from '../src/cache.js';
import { createPool } from '../src/db.js';

// Tests delete data, so they must only ever touch a database whose name ends in "_test".
export function testDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || '';
  const name = url ? new URL(url).pathname.slice(1) : '';
  if (!name.endsWith('_test')) {
    throw new Error(
      `Refusing to run tests against "${name || 'nothing'}". ` +
        'Set TEST_DATABASE_URL (or DATABASE_URL) to a database ending in _test.',
    );
  }
  return url;
}

export function testRedisUrl() {
  return process.env.TEST_REDIS_URL || process.env.REDIS_URL || '';
}

// Builds an app wired to the test database and the test Redis.
// "close" shuts both down at the end of a test file.
export function buildTestApp(overrides = {}, { redisUrl = testRedisUrl() } = {}) {
  const pool = createPool(testDatabaseUrl());
  const cache = createCache(redisUrl, { log: () => {} });
  const config = { ...loadConfig({}), rateLimitMax: 1000, staffApiKey: STAFF_KEY, ...overrides };
  const app = createApp({ pool, cache, config, logRequests: false });
  const close = async () => {
    await pool.end();
    await cache.close();
  };
  return { app, pool, cache, close };
}

export const STAFF_KEY = 'test-staff-key';

export function validShipment(extra = {}) {
  return {
    senderName: 'Ada Obi',
    senderPhone: '+1 206 555 0142',
    recipientName: 'Musa Bello',
    recipientPhone: '+1 404 555 0177',
    from: 'CHI',
    to: 'ATL',
    weightKg: 2.5,
    service: 'standard',
    ...extra,
  };
}
