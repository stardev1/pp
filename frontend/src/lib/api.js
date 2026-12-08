// api.js: every call to the backend goes through here.
// In development Vite forwards /api to Express. On a server, nginx should do the same.

export class ApiRequestError extends Error {
  constructor(status, body) {
    super(body?.error?.message ?? 'Something went wrong. Please try again.');
    this.status = status;
    this.code = body?.error?.code ?? 'UNKNOWN';
    this.details = body?.error?.details ?? [];
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiRequestError(0, {
      error: { message: 'We could not reach ParcelPath. Check your connection and try again.' },
    });
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiRequestError(response.status, body);
  return body;
}

export const api = {
  hubs: () => request('/api/hubs').then((b) => b.hubs),
  quote: ({ from, to, weightKg, service }) => {
    const params = new URLSearchParams({ from, to, weightKg: String(weightKg), service });
    return request(`/api/quote?${params}`).then((b) => b.quote);
  },
  createShipment: (shipment) =>
    request('/api/shipments', { method: 'POST', body: JSON.stringify(shipment) }),
  shipment: (code) => request(`/api/shipments/${encodeURIComponent(code)}`).then((b) => b.shipment),
};
