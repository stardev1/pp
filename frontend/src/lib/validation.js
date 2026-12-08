// Quick checks in the browser. The API checks everything again.
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/;

export function parseWeight(value) {
  const n = Number(value);
  return value !== '' && Number.isFinite(n) ? n : NaN;
}

export function validateSendForm(values) {
  const errors = {};
  for (const who of ['sender', 'recipient']) {
    const name = values[`${who}Name`].trim();
    if (name.length < 2 || name.length > 80) errors[`${who}Name`] = `Enter the ${who}'s full name.`;
    if (!PHONE_PATTERN.test(values[`${who}Phone`].trim())) {
      errors[`${who}Phone`] = `Enter the ${who}'s phone number, like +1 206 555 0142.`;
    }
  }
  if (!values.from) errors.from = 'Choose the hub the parcel leaves from.';
  if (!values.to) errors.to = 'Choose the hub the parcel goes to.';
  if (values.from && values.from === values.to) errors.to = 'Choose a different destination hub.';
  const w = parseWeight(values.weightKg);
  if (!(w >= 0.1 && w <= 50)) errors.weightKg = 'Enter a weight between 0.1 kg and 50 kg.';
  return errors;
}
