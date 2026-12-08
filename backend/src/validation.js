// validation.js
// Checks input before anything touches the database.
// Rule of thumb: never trust input from a browser.

export const SERVICES = ['standard', 'express'];
export const MIN_WEIGHT_KG = 0.1;
export const MAX_WEIGHT_KG = 50;

// A parcel moves through these steps, in this order, and never backwards.
export const STATUSES = [
  'booked',
  'received_at_hub',
  'in_transit',
  'arrived_at_hub',
  'out_for_delivery',
  'delivered',
];

const HUB_PATTERN = /^[A-Z]{3}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/;

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function hubCode(value) {
  return text(value).toUpperCase();
}

// Accepts numbers and numeric strings such as "2.5". Returns NaN otherwise.
function weight(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim())) return Number(value);
  return Number.NaN;
}

function checkRoute(from, to, weightKg, service, add) {
  if (!HUB_PATTERN.test(from)) add('from', 'Choose the hub the parcel leaves from.');
  if (!HUB_PATTERN.test(to)) add('to', 'Choose the hub the parcel goes to.');
  if (HUB_PATTERN.test(from) && from === to) add('to', 'Choose a different destination hub.');
  if (!(weightKg >= MIN_WEIGHT_KG && weightKg <= MAX_WEIGHT_KG)) {
    add('weightKg', `Enter a weight between ${MIN_WEIGHT_KG} kg and ${MAX_WEIGHT_KG} kg.`);
  }
  if (!SERVICES.includes(service)) add('service', 'Choose standard or express.');
}

// GET /api/quote?from=CHI&to=ATL&weightKg=2.5&service=express
export function validateQuote(query) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  const value = {
    from: hubCode(query.from),
    to: hubCode(query.to),
    weightKg: weight(query.weightKg),
    service: text(query.service) || 'standard',
  };
  checkRoute(value.from, value.to, value.weightKg, value.service, add);
  return { value, errors };
}

// POST /api/shipments
export function validateShipment(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  const value = {
    senderName: text(input.senderName),
    senderPhone: text(input.senderPhone),
    recipientName: text(input.recipientName),
    recipientPhone: text(input.recipientPhone),
    from: hubCode(input.from),
    to: hubCode(input.to),
    weightKg: weight(input.weightKg),
    service: text(input.service) || 'standard',
  };

  for (const who of ['sender', 'recipient']) {
    const name = value[`${who}Name`];
    if (name.length < 2 || name.length > 80) {
      add(`${who}Name`, `Enter the ${who}'s full name (2 to 80 characters).`);
    }
    if (!PHONE_PATTERN.test(value[`${who}Phone`])) {
      add(`${who}Phone`, `Enter the ${who}'s phone number, like +1 206 555 0142.`);
    }
  }
  checkRoute(value.from, value.to, value.weightKg, value.service, add);
  return { value, errors };
}

// POST /api/shipments/:code/events
export function validateEvent(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];
  const value = {
    status: text(input.status),
    hub: input.hub ? hubCode(input.hub) : null,
    note: text(input.note) || null,
  };
  if (!STATUSES.includes(value.status) || value.status === 'booked') {
    errors.push({ field: 'status', message: `Use one of: ${STATUSES.slice(1).join(', ')}.` });
  }
  if (value.hub && !HUB_PATTERN.test(value.hub)) {
    errors.push({ field: 'hub', message: 'Use a three-letter hub code, like CHI.' });
  }
  if (value.note && value.note.length > 200) {
    errors.push({ field: 'note', message: 'Keep the note under 200 characters.' });
  }
  return { value, errors };
}
