// GET /api/health
// Used by the deploy script, the smoke test and monitoring.
// It answers "is the API up AND can it reach the database?" and also reports
// the cache. A broken cache does not fail the check: the site still works
// without it, only a little slower.
import { Router } from 'express';

export function healthRouter({ pool, cache, appVersion }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const cacheStatus = await cache.status();
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'ok', cache: cacheStatus, version: appVersion });
    } catch {
      res.status(503).json({
        status: 'error',
        database: 'unreachable',
        cache: cacheStatus,
        version: appVersion,
      });
    }
  });

  return router;
}
