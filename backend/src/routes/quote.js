// GET /api/quote?from=CHI&to=ATL&weightKg=2.5&service=express
// Prices a parcel without booking it. Each combination is cached in Redis.
import { Router } from 'express';
import { ApiError } from '../errors.js';
import { quote } from '../pricing.js';
import { validateQuote } from '../validation.js';

export function quoteRouter({ pool, cache }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const { value, errors } = validateQuote(req.query);
    if (errors.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the quote details.', errors);
    }
    const weightKg = Math.round(value.weightKg * 100) / 100;
    const key = `quote:${value.from}:${value.to}:${weightKg}:${value.service}`;

    const cached = await cache.get(key);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ quote: cached });
    }

    const priced = await quote(pool, { ...value, weightKg });
    if (priced.problems) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Please check the quote details.',
        priced.problems,
      );
    }
    await cache.set(key, priced.result);
    res.set('X-Cache', cache.enabled ? 'MISS' : 'BYPASS');
    res.json({ quote: priced.result });
  });

  return router;
}
