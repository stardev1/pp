// Must match backend/src/validation.js
export const STATUS_LABELS = {
  booked: 'Booked',
  received_at_hub: 'Received at hub',
  in_transit: 'In transit',
  arrived_at_hub: 'Arrived at destination hub',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
};

export const TRACKING_PATTERN = /^PP-[A-HJ-NP-Z2-9]{8}$/;

// Prices come from the API in whole US cents (1650 means $16.50).
export const usd = (cents) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

export function formatDate(isoDate) {
  return new Date(`${isoDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
