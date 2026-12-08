// cache.js
// A small wrapper around Redis, an in-memory store we use as a cache.
//
// The golden rule of a cache: it may make the site FASTER, but it must never
// make the site BROKEN. If Redis is missing, slow or down, every function here
// quietly returns "no cached value" and the API falls back to PostgreSQL.
import { createClient } from 'redis';

const COMMAND_TIMEOUT_MS = 250;
export const KEY_PREFIX = 'parcelpath:v1:';

// Give up on a Redis command that takes too long, so a slow cache
// can never make a page slow.
function withTimeout(promise) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('cache timeout')), COMMAND_TIMEOUT_MS).unref(),
    ),
  ]);
}

export function createCache(redisUrl, { ttlSeconds = 300, log = console.log } = {}) {
  // No REDIS_URL means caching is switched off. Everything still works.
  if (!redisUrl) {
    return {
      enabled: false,
      async get() {
        return null;
      },
      async set() {},
      async clear() {
        return 0;
      },
      async status() {
        return 'disabled';
      },
      async close() {},
    };
  }

  const client = createClient({
    url: redisUrl,
    // Fail fast while disconnected, instead of queueing commands forever.
    disableOfflineQueue: true,
    socket: {
      connectTimeout: 2000,
      // Keep trying to reconnect in the background, at most every 5 seconds.
      reconnectStrategy: (retries) => Math.min(retries * 200, 5000),
    },
  });

  // Log only when the connection state changes, not on every retry.
  let lastState = '';
  const report = (state, detail = '') => {
    if (state !== lastState) log(`[cache] ${state}${detail ? `: ${detail}` : ''}`);
    lastState = state;
  };
  client.on('ready', () => report('connected'));
  client.on('error', (err) => report('unavailable', err.code || err.message));

  // Connect in the background. The API starts even if Redis is down.
  client.connect().catch(() => {});

  return {
    enabled: true,

    async get(key) {
      if (!client.isReady) return null;
      try {
        const raw = await withTimeout(client.get(KEY_PREFIX + key));
        return raw === null ? null : JSON.parse(raw);
      } catch {
        return null;
      }
    },

    async set(key, value) {
      if (!client.isReady) return;
      try {
        await withTimeout(client.set(KEY_PREFIX + key, JSON.stringify(value), { EX: ttlSeconds }));
      } catch {
        // A failed cache write is not an error for the visitor.
      }
    },

    // Delete every ParcelPath key. Used after the seed changes hubs or prices.
    async clear() {
      if (!client.isReady) return 0;
      let deleted = 0;
      for await (const keys of client.scanIterator({ MATCH: `${KEY_PREFIX}*`, COUNT: 100 })) {
        if (keys.length > 0) deleted += await client.del(keys);
      }
      return deleted;
    },

    async status() {
      if (!client.isReady) return 'unavailable';
      try {
        return (await withTimeout(client.ping())) === 'PONG' ? 'ok' : 'unavailable';
      } catch {
        return 'unavailable';
      }
    },

    async close() {
      if (client.isOpen) await client.close().catch(() => client.destroy());
      else client.destroy();
    },
  };
}

// Waits until the cache is connected (or gives up). Handy in scripts and tests.
export async function waitForCache(cache, timeoutMs = 3000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if ((await cache.status()) === 'ok') return true;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return false;
}
