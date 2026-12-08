// server.js
// Starts the API. On EC2, systemd runs this file and restarts it if it stops.
import { readFileSync } from 'node:fs';
import { createApp } from './app.js';
import { createCache } from './cache.js';
import { loadConfig } from './config.js';
import { createPool } from './db.js';

// Each release contains a VERSION file. /api/health reports it, so the
// deploy script can check that the NEW release is the one answering.
function releaseVersion() {
  try {
    return readFileSync(new URL('../../VERSION', import.meta.url), 'utf8').trim();
  } catch {
    return 'dev';
  }
}

const config = loadConfig({
  ...process.env,
  APP_VERSION: process.env.APP_VERSION ?? releaseVersion(),
});
const pool = createPool(config.databaseUrl);
const cache = createCache(config.redisUrl, { ttlSeconds: config.cacheTtlSeconds });
const app = createApp({ pool, cache, config });

const server = app.listen(config.port, config.host, () => {
  console.log(`ParcelPath API ${config.appVersion} listening on ${config.host}:${config.port}`);
});

// systemd sends SIGTERM on "systemctl restart". Finish open requests, then exit.
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(() => {
    Promise.allSettled([pool.end(), cache.close()]).finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
