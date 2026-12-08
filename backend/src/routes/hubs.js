// GET /api/hubs
// Cache-aside: ask Redis first (X-Cache: HIT). On a miss, ask PostgreSQL,
// save the answer in Redis, then reply (X-Cache: MISS).
import { Router } from 'express';

export function hubsRouter({ pool, cache }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const cached = await cache.get('hubs');
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ hubs: cached });
    }
    const { rows } = await pool.query(
      'SELECT code, name, city, region, address, phone, hours FROM hubs ORDER BY id',
    );
    await cache.set('hubs', rows);
    res.set('X-Cache', cache.enabled ? 'MISS' : 'BYPASS');
    res.json({ hubs: rows });
  });

  return router;
}
