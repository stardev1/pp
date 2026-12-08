// POST /api/shipments                 book a parcel (rate limited)
// GET  /api/shipments/:code           track a parcel (never cached)
// POST /api/shipments/:code/events    hub staff update the status (needs X-Staff-Key)
import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { ApiError } from '../errors.js';
import { quote } from '../pricing.js';
import { generateTrackingCode, TRACKING_PATTERN } from '../tracking.js';
import { STATUSES, validateEvent, validateShipment } from '../validation.js';

const UNIQUE_VIOLATION = '23505';

// First name only: the tracking page is public to anyone with the code.
const firstName = (name) => name.split(/\s+/)[0];

function sameSecret(given, expected) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function checkCode(raw) {
  const code = String(raw).toUpperCase();
  if (!TRACKING_PATTERN.test(code)) {
    throw new ApiError(400, 'INVALID_TRACKING_CODE', 'Tracking codes look like PP-7K2M9QXA.');
  }
  return code;
}

export function shipmentsRouter({ pool, bookingLimiter, staffApiKey }) {
  const router = Router();

  router.post('/', bookingLimiter, async (req, res) => {
    const { value, errors } = validateShipment(req.body);
    if (errors.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', errors);
    }
    const weightKg = Math.round(value.weightKg * 100) / 100;
    const priced = await quote(pool, { ...value, weightKg });
    if (priced.problems) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Please check the highlighted fields.',
        priced.problems,
      );
    }
    const { origin, destination, result } = priced;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const trackingCode = generateTrackingCode();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query(
          `INSERT INTO shipments
             (tracking_code, sender_name, sender_phone, recipient_name, recipient_phone,
              origin_hub_id, destination_hub_id, weight_kg, service, price_cents, eta_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
                   (now() AT TIME ZONE 'America/Chicago')::date + $11::int)
           RETURNING id, to_char(eta_date, 'YYYY-MM-DD') AS eta_date`,
          [
            trackingCode,
            value.senderName,
            value.senderPhone,
            value.recipientName,
            value.recipientPhone,
            origin.id,
            destination.id,
            weightKg,
            value.service,
            result.priceCents,
            result.etaDays,
          ],
        );
        await client.query(
          `INSERT INTO shipment_events (shipment_id, status, hub_id, note)
           VALUES ($1, 'booked', $2, 'Shipment booked online')`,
          [rows[0].id, origin.id],
        );
        await client.query('COMMIT');
        return res.status(201).json({
          trackingCode,
          status: 'booked',
          priceCents: result.priceCents,
          etaDate: rows[0].eta_date,
        });
      } catch (err) {
        await client.query('ROLLBACK');
        if (err.code !== UNIQUE_VIOLATION) throw err;
      } finally {
        client.release();
      }
    }
    throw new Error('Could not create a unique tracking code');
  });

  router.get('/:code', async (req, res) => {
    const code = checkCode(req.params.code);
    const { rows } = await pool.query(
      `SELECT s.id, s.tracking_code AS "trackingCode", s.status, s.service,
              s.weight_kg::float AS "weightKg", s.price_cents AS "priceCents",
              to_char(s.eta_date, 'YYYY-MM-DD') AS "etaDate",
              s.sender_name AS "senderName", s.recipient_name AS "recipientName",
              o.code AS "fromCode", o.city AS "fromCity", d.code AS "toCode", d.city AS "toCity"
         FROM shipments s
         JOIN hubs o ON o.id = s.origin_hub_id
         JOIN hubs d ON d.id = s.destination_hub_id
        WHERE s.tracking_code = $1`,
      [code],
    );
    if (rows.length === 0) {
      throw new ApiError(404, 'NOT_FOUND', 'We could not find a parcel with that tracking code.');
    }
    const shipment = rows[0];
    const events = await pool.query(
      `SELECT e.status, h.city, e.note, e.created_at AS "at"
         FROM shipment_events e
         LEFT JOIN hubs h ON h.id = e.hub_id
        WHERE e.shipment_id = $1
        ORDER BY e.created_at, e.id`,
      [shipment.id],
    );
    // Never return phone numbers or full names here.
    res.json({
      shipment: {
        trackingCode: shipment.trackingCode,
        status: shipment.status,
        service: shipment.service,
        weightKg: shipment.weightKg,
        priceCents: shipment.priceCents,
        etaDate: shipment.etaDate,
        fromCode: shipment.fromCode,
        fromCity: shipment.fromCity,
        toCode: shipment.toCode,
        toCity: shipment.toCity,
        senderFirstName: firstName(shipment.senderName),
        recipientFirstName: firstName(shipment.recipientName),
        events: events.rows,
      },
    });
  });

  router.post('/:code/events', async (req, res) => {
    if (!staffApiKey) {
      throw new ApiError(
        503,
        'STAFF_UPDATES_DISABLED',
        'Status updates are switched off on this server.',
      );
    }
    if (!sameSecret(req.get('X-Staff-Key'), staffApiKey)) {
      throw new ApiError(401, 'UNAUTHORIZED', 'A valid X-Staff-Key header is required.');
    }
    const code = checkCode(req.params.code);
    const { value, errors } = validateEvent(req.body);
    if (errors.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the status update.', errors);
    }

    const { rows } = await pool.query('SELECT id, status FROM shipments WHERE tracking_code = $1', [
      code,
    ]);
    if (rows.length === 0) {
      throw new ApiError(404, 'NOT_FOUND', 'We could not find a parcel with that tracking code.');
    }
    const current = rows[0];
    if (STATUSES.indexOf(value.status) <= STATUSES.indexOf(current.status)) {
      throw new ApiError(
        409,
        'INVALID_STATUS_CHANGE',
        `A ${current.status} parcel cannot move to ${value.status}.`,
      );
    }

    let hubId = null;
    if (value.hub) {
      const hub = await pool.query('SELECT id FROM hubs WHERE code = $1', [value.hub]);
      if (hub.rowCount === 0) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the status update.', [
          { field: 'hub', message: 'We do not have a hub with that code.' },
        ]);
      }
      hubId = hub.rows[0].id;
    }

    await pool.query(
      'INSERT INTO shipment_events (shipment_id, status, hub_id, note) VALUES ($1, $2, $3, $4)',
      [current.id, value.status, hubId, value.note],
    );
    await pool.query('UPDATE shipments SET status = $1 WHERE id = $2', [value.status, current.id]);
    res.status(201).json({ trackingCode: code, status: value.status });
  });

  return router;
}
