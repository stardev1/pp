import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createCache, waitForCache } from '../src/cache.js';
import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { buildTestApp } from './helpers.js';

describe('GET /api/health', () => {
  const { app, cache, close } = buildTestApp({ appVersion: 'test-1' });
  afterAll(() => close());

  it('returns ok when the database and the cache are reachable', async () => {
    await waitForCache(cache);
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'ok', cache: 'ok', version: 'test-1' });
  });

  it('returns 503 when the database is unreachable', async () => {
    // Port 1 has nothing listening, so the database check must fail.
    const badPool = createPool('postgres://nobody:nothing@127.0.0.1:1/missing_test');
    const noCache = createCache('');
    const badApp = createApp({
      pool: badPool,
      cache: noCache,
      config: loadConfig({}),
      logRequests: false,
    });
    const res = await request(badApp).get('/api/health');
    await badPool.end();
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('error');
    expect(res.body.database).toBe('unreachable');
  });

  it('stays healthy when Redis is down, because the cache is optional', async () => {
    const down = buildTestApp({}, { redisUrl: 'redis://127.0.0.1:1' });
    const res = await request(down.app).get('/api/health');
    await down.close();
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('ok');
    expect(res.body.cache).toBe('unavailable');
  });

  it('sends security headers from helmet', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
