-- 001_create_tables.sql
-- Tables for ParcelPath. Each migration file runs once, in order,
-- and the runner records it in the schema_migrations table.

-- Delivery hubs (the branches where parcels are dropped off and collected).
CREATE TABLE IF NOT EXISTS hubs (
  id         SERIAL PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,           -- short code used in URLs, e.g. CHI
  name       TEXT NOT NULL,
  city       TEXT NOT NULL,
  region     TEXT NOT NULL,                  -- used to price a delivery
  address    TEXT NOT NULL,
  phone      TEXT NOT NULL,                  -- fictional numbers only
  hours      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Price bands: within one region, or across regions.
CREATE TABLE IF NOT EXISTS rate_bands (
  band          TEXT PRIMARY KEY CHECK (band IN ('same_region', 'national')),
  label         TEXT NOT NULL,
  base_fee      INTEGER NOT NULL CHECK (base_fee >= 0),      -- US cents
  per_kg        INTEGER NOT NULL CHECK (per_kg >= 0),        -- US cents per kg
  standard_days INTEGER NOT NULL CHECK (standard_days > 0)
);

CREATE TABLE IF NOT EXISTS shipments (
  id                 SERIAL PRIMARY KEY,
  tracking_code      TEXT NOT NULL UNIQUE,     -- e.g. PP-7K2M9QXA
  sender_name        TEXT NOT NULL,
  sender_phone       TEXT NOT NULL,
  recipient_name     TEXT NOT NULL,
  recipient_phone    TEXT NOT NULL,
  origin_hub_id      INTEGER NOT NULL REFERENCES hubs (id),
  destination_hub_id INTEGER NOT NULL REFERENCES hubs (id),
  weight_kg          NUMERIC(5, 2) NOT NULL CHECK (weight_kg > 0),
  service            TEXT NOT NULL CHECK (service IN ('standard', 'express')),
  price_cents        INTEGER NOT NULL CHECK (price_cents >= 0),  -- US cents
  eta_date           DATE NOT NULL,
  status             TEXT NOT NULL DEFAULT 'booked',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (origin_hub_id <> destination_hub_id)
);

-- Every status change is kept, so the tracking page can show a timeline.
CREATE TABLE IF NOT EXISTS shipment_events (
  id          SERIAL PRIMARY KEY,
  shipment_id INTEGER NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  status      TEXT NOT NULL,
  hub_id      INTEGER REFERENCES hubs (id),
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shipment_events_shipment_idx ON shipment_events (shipment_id, created_at);
