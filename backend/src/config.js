// config.js
// All settings come from environment variables, never from code.
// This makes the same code run on a laptop, in GitHub Actions,
// on EC2 and (later in the course) inside a container.

function toInt(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export function loadConfig(env = process.env) {
  return {
    nodeEnv: env.NODE_ENV ?? 'development',
    host: env.HOST ?? '127.0.0.1',
    port: toInt(env.PORT, 3000),
    databaseUrl: env.DATABASE_URL ?? '',
    // Redis cache. Empty means "no cache": the API still works, just without caching.
    redisUrl: env.REDIS_URL ?? '',
    cacheTtlSeconds: toInt(env.CACHE_TTL_SECONDS, 300),
    // Comma separated list of allowed browser origins. Empty means same origin only.
    corsOrigins: (env.CORS_ORIGIN ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    // How many new shipments one IP address may book in the rate limit window.
    rateLimitMax: toInt(env.RATE_LIMIT_MAX, 10),
    rateLimitWindowMs: toInt(env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    // Set to 1 when running behind nginx so we see the real client IP.
    trustProxy: env.TRUST_PROXY === '1',
    appVersion: env.APP_VERSION ?? 'dev',
    // Shared secret that hub staff send in the X-Staff-Key header to update a parcel.
    // Empty means status updates are switched off.
    staffApiKey: env.STAFF_API_KEY ?? '',
  };
}
