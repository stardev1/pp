-- seed.sql
-- Fictional hubs and price bands for the training project.
-- Phone numbers use the 555-0100 to 555-0199 range, which is reserved for fiction.
-- Prices are in US cents: 800 means $8.00.
-- Idempotent: running it twice gives the same result. It never touches shipments.

INSERT INTO hubs (code, name, city, region, address, phone, hours)
VALUES
  ('CHI', 'ParcelPath Chicago Hub', 'Chicago', 'Midwest',
   '1200 Freightway Drive, Chicago, IL', '+1 312 555 0101', 'Mon to Sat, 7:00 am to 8:00 pm'),
  ('DET', 'ParcelPath Detroit Hub', 'Detroit', 'Midwest',
   '450 Assembly Avenue, Detroit, MI', '+1 313 555 0102', 'Mon to Sat, 8:00 am to 6:00 pm'),
  ('ATL', 'ParcelPath Atlanta Hub', 'Atlanta', 'South',
   '78 Peachline Parkway, Atlanta, GA', '+1 404 555 0103', 'Mon to Sat, 7:00 am to 8:00 pm'),
  ('DAL', 'ParcelPath Dallas Hub', 'Dallas', 'South',
   '2300 Trinity Depot Road, Dallas, TX', '+1 214 555 0104', 'Mon to Sat, 8:00 am to 6:00 pm'),
  ('SEA', 'ParcelPath Seattle Hub', 'Seattle', 'West',
   '16 Harborview Terminal, Seattle, WA', '+1 206 555 0105', 'Mon to Sat, 8:00 am to 5:00 pm')
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  city = EXCLUDED.city,
  region = EXCLUDED.region,
  address = EXCLUDED.address,
  phone = EXCLUDED.phone,
  hours = EXCLUDED.hours;

INSERT INTO rate_bands (band, label, base_fee, per_kg, standard_days)
VALUES
  ('same_region', 'Within the same region', 800, 125, 2),
  ('national', 'Across regions', 1200, 175, 4)
ON CONFLICT (band) DO UPDATE SET
  label = EXCLUDED.label,
  base_fee = EXCLUDED.base_fee,
  per_kg = EXCLUDED.per_kg,
  standard_days = EXCLUDED.standard_days;
