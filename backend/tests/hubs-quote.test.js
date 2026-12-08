import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { waitForCache } from '../src/cache.js';
import { priceFor } from '../src/pricing.js';
import { buildTestApp } from './helpers.js';

const { app, cache, close } = buildTestApp();
beforeAll(async () => {
  await waitForCache(cache);
  await cache.clear();
});
afterAll(() => close());

describe('GET /api/hubs', () => {
  it('lists the five hubs in order', async () => {
    const res = await request(app).get('/api/hubs');
    expect(res.status).toBe(200);
    expect(res.body.hubs.map((h) => h.code)).toEqual(['CHI', 'DET', 'ATL', 'DAL', 'SEA']);
    expect(res.body.hubs[0]).toHaveProperty('address');
  });

  it('is answered from Redis the second time', async () => {
    await cache.clear();
    const first = await request(app).get('/api/hubs');
    const second = await request(app).get('/api/hubs');
    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.body).toEqual(first.body);
  });
});

describe('GET /api/quote', () => {
  it('prices a parcel inside one region', async () => {
    const res = await request(app).get('/api/quote?from=CHI&to=DET&weightKg=2');
    expect(res.status).toBe(200);
    expect(res.body.quote).toMatchObject({
      band: 'same_region',
      priceCents: 1050,
      etaDays: 2,
      service: 'standard',
    });
  });

  it('prices a parcel across regions, and express costs more but arrives sooner', async () => {
    const standard = await request(app)
      .get('/api/quote')
      .query({ from: 'chi', to: 'atl', weightKg: '2.5' });
    const express = await request(app)
      .get('/api/quote')
      .query({ from: 'CHI', to: 'ATL', weightKg: '2.5', service: 'express' });
    expect(standard.body.quote).toMatchObject({ band: 'national', priceCents: 1650, etaDays: 4 });
    expect(express.body.quote).toMatchObject({ priceCents: 2475, etaDays: 2 });
  });

  it('caches each quote', async () => {
    const query = { from: 'DAL', to: 'SEA', weightKg: '7' };
    const first = await request(app).get('/api/quote').query(query);
    const second = await request(app).get('/api/quote').query(query);
    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
  });

  it('rejects the same hub, a bad weight and a bad service', async () => {
    const res = await request(app)
      .get('/api/quote')
      .query({ from: 'CHI', to: 'CHI', weightKg: '80', service: 'rocket' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(['to', 'weightKg', 'service']);
  });

  it('rejects a hub that does not exist', async () => {
    const res = await request(app).get('/api/quote?from=ZZZ&to=ATL&weightKg=1');
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('from');
  });

  it('still works when Redis is down', async () => {
    const down = buildTestApp({}, { redisUrl: 'redis://127.0.0.1:1' });
    const res = await request(down.app).get('/api/quote?from=CHI&to=DET&weightKg=1');
    await down.close();
    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBe('MISS');
  });
});

describe('priceFor', () => {
  it('rounds up to the next 25 cents', () => {
    const band = { base_fee: 1200, per_kg: 175, standard_days: 4 };
    expect(priceFor(band, 0.3, 'standard')).toEqual({ priceCents: 1275, etaDays: 4 });
  });
});
