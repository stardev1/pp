// pricing.js
// Works out the price and delivery time for a parcel.
//   price = base fee + (weight x price per kg), rounded up to the next 25 cents
//   all amounts are whole US cents (1650 means $16.50)
//   express costs 50% more and takes about half the time

export function bandFor(originRegion, destinationRegion) {
  return originRegion === destinationRegion ? 'same_region' : 'national';
}

export function priceFor(band, weightKg, service) {
  let price = band.base_fee + weightKg * band.per_kg;
  if (service === 'express') price *= 1.5;
  // Round to 2 decimals first so floating point noise never adds an extra 25 cents.
  const cents = Math.ceil(Math.round(price * 100) / 100 / 25) * 25;
  const etaDays =
    service === 'express' ? Math.max(1, Math.ceil(band.standard_days / 2)) : band.standard_days;
  return { priceCents: cents, etaDays };
}

// Loads the two hubs and the price band, then prices the parcel.
// Returns null (and a list of problems) if a hub does not exist.
export async function quote(pool, { from, to, weightKg, service }) {
  const { rows: hubs } = await pool.query(
    'SELECT id, code, city, region FROM hubs WHERE code = ANY($1::text[])',
    [[from, to]],
  );
  const origin = hubs.find((h) => h.code === from);
  const destination = hubs.find((h) => h.code === to);
  const problems = [];
  if (!origin) problems.push({ field: 'from', message: 'We do not have a hub with that code.' });
  if (!destination) problems.push({ field: 'to', message: 'We do not have a hub with that code.' });
  if (problems.length > 0) return { problems };

  const bandName = bandFor(origin.region, destination.region);
  const { rows } = await pool.query('SELECT * FROM rate_bands WHERE band = $1', [bandName]);
  if (rows.length === 0) throw new Error(`Missing rate band ${bandName}. Run the seed.`);
  const { priceCents, etaDays } = priceFor(rows[0], weightKg, service);

  return {
    origin,
    destination,
    result: {
      from: origin.code,
      to: destination.code,
      band: bandName,
      bandLabel: rows[0].label,
      weightKg,
      service,
      priceCents,
      etaDays,
    },
  };
}
