import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { STAFF_KEY, buildTestApp, validShipment } from './helpers.js';

const { app, close } = buildTestApp();
afterAll(() => close());

async function book(extra) {
  const res = await request(app).post('/api/shipments').send(validShipment(extra));
  expect(res.status).toBe(201);
  return res.body.trackingCode;
}

describe('POST /api/shipments', () => {
  it('books a parcel and returns a tracking code, price and delivery date', async () => {
    const res = await request(app).post('/api/shipments').send(validShipment());
    expect(res.status).toBe(201);
    expect(res.body.trackingCode).toMatch(/^PP-[A-HJ-NP-Z2-9]{8}$/);
    expect(res.body).toMatchObject({ status: 'booked', priceCents: 1650 });
    expect(res.body.etaDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('lists every problem when the body is empty', async () => {
    const res = await request(app).post('/api/shipments').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(
      expect.arrayContaining([
        'senderName',
        'senderPhone',
        'recipientName',
        'recipientPhone',
        'from',
        'to',
        'weightKg',
      ]),
    );
  });

  it('rejects an invalid phone number', async () => {
    const res = await request(app)
      .post('/api/shipments')
      .send(validShipment({ recipientPhone: 'call me' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { field: 'recipientPhone', message: expect.any(String) },
    ]);
  });

  it('rejects a hub that does not exist', async () => {
    const res = await request(app)
      .post('/api/shipments')
      .send(validShipment({ to: 'XYZ' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('to');
  });

  it('returns a JSON error for a broken JSON body', async () => {
    const res = await request(app)
      .post('/api/shipments')
      .set('Content-Type', 'application/json')
      .send('{"from": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/shipments/:code', () => {
  it('shows the parcel and its timeline, with first names only and no phone numbers', async () => {
    const code = await book();
    const res = await request(app).get(`/api/shipments/${code.toLowerCase()}`);
    expect(res.status).toBe(200);
    expect(res.body.shipment).toMatchObject({
      trackingCode: code,
      status: 'booked',
      fromCity: 'Chicago',
      toCity: 'Atlanta',
      senderFirstName: 'Ada',
      recipientFirstName: 'Musa',
      weightKg: 2.5,
    });
    expect(res.body.shipment.events).toHaveLength(1);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('Obi');
    expect(text).not.toContain('800 000');
    expect(res.headers['x-cache']).toBeUndefined();
  });

  it('returns 404 for an unknown code and 400 for a badly formatted one', async () => {
    expect((await request(app).get('/api/shipments/PP-ZZZZZZZZ')).status).toBe(404);
    const bad = await request(app).get('/api/shipments/hello');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_TRACKING_CODE');
  });
});

describe('POST /api/shipments/:code/events (hub staff)', () => {
  it('refuses updates without the right X-Staff-Key', async () => {
    const code = await book();
    const none = await request(app)
      .post(`/api/shipments/${code}/events`)
      .send({ status: 'in_transit' });
    const wrong = await request(app)
      .post(`/api/shipments/${code}/events`)
      .set('X-Staff-Key', 'guess')
      .send({ status: 'in_transit' });
    expect(none.status).toBe(401);
    expect(wrong.status).toBe(401);
  });

  it('moves a parcel forward and shows it on the timeline', async () => {
    const code = await book();
    const res = await request(app)
      .post(`/api/shipments/${code}/events`)
      .set('X-Staff-Key', STAFF_KEY)
      .send({ status: 'received_at_hub', hub: 'CHI', note: 'Dropped off at the counter' });
    expect(res.status).toBe(201);
    const track = await request(app).get(`/api/shipments/${code}`);
    expect(track.body.shipment.status).toBe('received_at_hub');
    expect(track.body.shipment.events.map((e) => e.status)).toEqual(['booked', 'received_at_hub']);
  });

  it('never lets a parcel go backwards', async () => {
    const code = await book();
    const send = (status) =>
      request(app)
        .post(`/api/shipments/${code}/events`)
        .set('X-Staff-Key', STAFF_KEY)
        .send({ status });
    expect((await send('in_transit')).status).toBe(201);
    const back = await send('received_at_hub');
    expect(back.status).toBe(409);
    expect(back.body.error.code).toBe('INVALID_STATUS_CHANGE');
  });

  it('rejects an unknown status', async () => {
    const code = await book();
    const res = await request(app)
      .post(`/api/shipments/${code}/events`)
      .set('X-Staff-Key', STAFF_KEY)
      .send({ status: 'lost_in_space' });
    expect(res.status).toBe(400);
  });

  it('is switched off when no STAFF_API_KEY is set', async () => {
    const off = buildTestApp({ staffApiKey: '' });
    const res = await request(off.app)
      .post('/api/shipments/PP-ZZZZZZZZ/events')
      .send({ status: 'in_transit' });
    await off.close();
    expect(res.status).toBe(503);
  });
});

describe('rate limiting', () => {
  it('blocks a fourth booking attempt when the limit is three', async () => {
    const limited = buildTestApp({ rateLimitMax: 3 }, { redisUrl: '' });
    for (let i = 0; i < 3; i += 1) await request(limited.app).post('/api/shipments').send({});
    const res = await request(limited.app).post('/api/shipments').send({});
    await limited.close();
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
