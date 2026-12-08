import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockApi, renderAt } from './helpers.jsx';

describe('site layout', () => {
  it('shows the main navigation and a skip link', () => {
    mockApi();
    renderAt('/');
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main',
    );
    expect(screen.getAllByRole('link', { name: 'Send a Parcel' }).length).toBeGreaterThan(0);
  });

  it('says at the top and in the footer that this is a fictional training project', () => {
    mockApi();
    renderAt('/hubs');
    expect(screen.getByText(/is a fictional company for education only/)).toBeInTheDocument();
    expect(screen.getByText(/resemblance to a real company is a coincidence/)).toBeInTheDocument();
  });

  it('opens the mobile menu with an accessible toggle', async () => {
    mockApi();
    renderAt('/');
    const toggle = screen.getByRole('button', { name: /menu/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows a friendly page for unknown addresses', () => {
    mockApi();
    renderAt('/no-such-page');
    expect(screen.getByRole('heading', { name: /could not find that page/i })).toBeInTheDocument();
  });
});
