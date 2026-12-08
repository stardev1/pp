import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import App from '../src/App.jsx';

export const HUBS = [
  {
    code: 'CHI',
    name: 'ParcelPath Chicago Hub',
    city: 'Chicago',
    region: 'Midwest',
    address: '12 Creek Road',
    phone: '+1 312 555 0101',
    hours: 'Mon to Sat',
  },
  {
    code: 'ATL',
    name: 'ParcelPath Atlanta Hub',
    city: 'Atlanta',
    region: 'South',
    address: '30 Ahmadu Bello Way',
    phone: '+1 404 555 0103',
    hours: 'Mon to Sat',
  },
];

export const SHIPMENT = {
  trackingCode: 'PP-7K2M9QXA',
  status: 'in_transit',
  service: 'standard',
  weightKg: 2.5,
  priceCents: 1650,
  etaDate: '2030-01-10',
  fromCode: 'CHI',
  fromCity: 'Chicago',
  toCode: 'ATL',
  toCity: 'Atlanta',
  senderFirstName: 'Ada',
  recipientFirstName: 'Musa',
  events: [
    {
      status: 'booked',
      city: 'Chicago',
      note: 'Shipment booked online',
      at: '2030-01-06T09:00:00Z',
    },
    { status: 'in_transit', city: null, note: null, at: '2030-01-07T09:00:00Z' },
  ],
};

export function json(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}

// A fake backend. Each test can override one route with "overrides".
export function mockApi(overrides = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    const key = `${options.method ?? 'GET'} ${pathname}`;
    if (overrides[key]) return overrides[key]({ searchParams, options });
    if (pathname === '/api/hubs') return json({ hubs: HUBS });
    if (pathname === '/api/quote') {
      return json({
        quote: {
          from: searchParams.get('from'),
          to: searchParams.get('to'),
          band: 'national',
          bandLabel: 'Across regions',
          priceCents: 1650,
          etaDays: 4,
        },
      });
    }
    if (pathname === `/api/shipments/${SHIPMENT.trackingCode}`) return json({ shipment: SHIPMENT });
    return json(
      {
        error: {
          code: 'NOT_FOUND',
          message: 'We could not find a parcel with that tracking code.',
        },
      },
      404,
    );
  });
}

export function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
