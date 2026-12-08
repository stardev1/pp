import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { Icon, LogoMark } from './Icons.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/track', label: 'Track a Parcel' },
  { to: '/hubs', label: 'Our Hubs' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  // Close the mobile menu after choosing a page.
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <p className="training-banner">
        <strong>Training project:</strong> ParcelPath is a fictional company for education only.
        Please do not enter real personal details.
      </p>
      <div className="container site-header__inner">
        <Link to="/" className="brand" aria-label="ParcelPath home">
          <LogoMark />
          <span className="brand__name">ParcelPath</span>
        </Link>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name={open ? 'close' : 'menu'} size={20} />
          Menu
        </button>
        <nav id="site-nav" className="site-nav" aria-label="Main" data-open={open}>
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={close}>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink to="/send" className="nav-cta" onClick={close}>
                Send a Parcel
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div>
            <h2>ParcelPath</h2>
            <p>Simple, trackable parcel delivery between five cities in the United States.</p>
          </div>
          <nav aria-label="Footer">
            <h2>Visit</h2>
            <ul>
              <li>
                <Link to="/track">Track a Parcel</Link>
              </li>
              <li>
                <Link to="/hubs">Hubs and opening hours</Link>
              </li>
              <li>
                <Link to="/send">Send a Parcel</Link>
              </li>
            </ul>
          </nav>
          <div>
            <h2>What we carry</h2>
            <p>Parcels up to 50 kg. No cash, valuables, liquids or hazardous items.</p>
          </div>
        </div>
        <p className="disclaimer">
          <strong>Training project.</strong> ParcelPath is a fictional company created for the
          10Alytics DevOps Bootcamp mini capstone. Any resemblance to a real company is a
          coincidence. The hubs, addresses, prices and phone numbers are made up, and no parcel will
          be collected or delivered. Do not enter real personal details.
        </p>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
