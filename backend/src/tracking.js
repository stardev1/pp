// tracking.js
// Creates tracking codes such as PP-7K2M9QXA.
// We skip 0, O, 1 and I because they are easy to confuse when read aloud.
import { randomInt } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const TRACKING_PATTERN = /^PP-[A-HJ-NP-Z2-9]{8}$/;

export function generateTrackingCode() {
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `PP-${code}`;
}
