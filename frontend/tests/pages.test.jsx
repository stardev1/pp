import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { json, mockApi, renderAt } from './helpers.jsx';

describe('Home page', () => {
  it('loads the hubs from the API', async () => {
    mockApi();
    renderAt('/');
    expect(await screen.findByText('Chicago')).toBeInTheDocument();
    expect(screen.getByText('Atlanta')).toBeInTheDocument();
  });

  it('shows an error with a retry button when the API fails', async () => {
    mockApi({ 'GET /api/hubs': () => json({ error: { message: 'Database down' } }, 503) });
    renderAt('/');
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Database down')).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('rejects a badly formatted tracking code before calling the API', async () => {
    mockApi();
    renderAt('/');
    await userEvent.type(screen.getByLabelText('Tracking code'), 'hello');
    await userEvent.click(screen.getByRole('button', { name: 'Track' }));
    expect(screen.getByText('Tracking codes look like PP-7K2M9QXA.')).toBeInTheDocument();
  });
});

describe('Track page', () => {
  it('shows the parcel, its status and the newest event first', async () => {
    mockApi();
    renderAt('/track/PP-7K2M9QXA');
    expect(await screen.findByTestId('tracking-code')).toHaveTextContent('PP-7K2M9QXA');
    expect(screen.getAllByText('In transit').length).toBeGreaterThan(0);
    const items = screen
      .getAllByRole('listitem')
      .filter((li) => li.className.includes('timeline__item'));
    expect(items[0]).toHaveTextContent('In transit');
    expect(items[1]).toHaveTextContent('Booked');
  });

  it('explains when a parcel does not exist', async () => {
    mockApi();
    renderAt('/track/PP-ZZZZZZZZ');
    expect(
      await screen.findByRole('heading', { name: 'We could not find that parcel' }),
    ).toBeInTheDocument();
  });

  it('goes from the home page to the tracking page', async () => {
    mockApi();
    renderAt('/');
    await userEvent.type(screen.getByLabelText('Tracking code'), 'pp-7k2m9qxa');
    await userEvent.click(screen.getByRole('button', { name: 'Track' }));
    expect(await screen.findByTestId('tracking-code')).toHaveTextContent('PP-7K2M9QXA');
  });
});

describe('Hubs page', () => {
  it('lists addresses and fictional phone numbers', async () => {
    mockApi();
    renderAt('/hubs');
    expect(await screen.findByText('12 Creek Road')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+1 312 555 0101' })).toHaveAttribute(
      'href',
      'tel:+13125550101',
    );
  });
});

describe('Send page', () => {
  it('shows an error summary when submitted empty', async () => {
    mockApi();
    renderAt('/send');
    await userEvent.click(screen.getByRole('button', { name: 'Book delivery' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please fix the following');
    expect(screen.getByLabelText("Sender's full name")).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a live price, books the parcel and opens its tracking page', async () => {
    mockApi({
      'POST /api/shipments': () =>
        json(
          {
            trackingCode: 'PP-7K2M9QXA',
            status: 'booked',
            priceCents: 1650,
            etaDate: '2030-01-10',
          },
          201,
        ),
    });
    renderAt('/send');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Sender's full name"), 'Ada Obi');
    await user.type(screen.getByLabelText("Sender's phone"), '+1 206 555 0142');
    await user.type(screen.getByLabelText("Recipient's full name"), 'Musa Bello');
    await user.type(screen.getByLabelText("Recipient's phone"), '+1 404 555 0177');
    await screen.findAllByRole('option', { name: 'Chicago (CHI)' });
    await user.selectOptions(screen.getByLabelText('From hub'), 'CHI');
    await user.selectOptions(screen.getByLabelText('To hub'), 'ATL');
    await user.type(screen.getByLabelText('Weight (kg)'), '2.5');
    expect(await screen.findByTestId('price')).toHaveTextContent('$16.50');
    await user.click(screen.getByRole('button', { name: 'Book delivery' }));
    expect(await screen.findByText(/Booked\./)).toBeInTheDocument();
    expect(screen.getByTestId('tracking-code')).toHaveTextContent('PP-7K2M9QXA');
  });
});
