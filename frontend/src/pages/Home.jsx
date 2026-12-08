import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { HeroIllustration, Icon } from '../components/Icons.jsx';
import { ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { TRACKING_PATTERN } from '../lib/constants.js';
import { useApi } from '../lib/useApi.js';

const SERVICES = [
  { icon: 'truck', title: 'Standard delivery', text: '2 to 4 days between our five hub cities.' },
  { icon: 'bolt', title: 'Express delivery', text: 'About twice as fast, for 50% more.' },
  { icon: 'search', title: 'Live tracking', text: 'Follow every step with your tracking code.' },
];

const STEPS = [
  {
    title: 'Book online',
    text: 'Enter the sender, recipient and weight. You get a price and a tracking code.',
  },
  { title: 'Drop it off', text: 'Bring the parcel to your nearest hub and quote your code.' },
  { title: 'Track it home', text: 'Watch it move from hub to hub until it is delivered.' },
];

export function TrackForm({ initial = '', autoFocus = false }) {
  const navigate = useNavigate();
  const [code, setCode] = useState(initial);
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!TRACKING_PATTERN.test(clean)) {
      setError('Tracking codes look like PP-7K2M9QXA.');
      return;
    }
    setError('');
    navigate(`/track/${clean}`);
  }

  return (
    <form className="track-form" onSubmit={submit} noValidate>
      <label htmlFor="tracking-code">Tracking code</label>
      <div className="track-form__row">
        <input
          id="tracking-code"
          type="text"
          placeholder="PP-7K2M9QXA"
          autoComplete="off"
          autoFocus={autoFocus}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? 'tracking-code-error' : undefined}
        />
        <button type="submit" className="button">
          Track
        </button>
      </div>
      {error && (
        <span className="field-error" id="tracking-code-error">
          {error}
        </span>
      )}
    </form>
  );
}

export default function Home() {
  const hubs = useApi(() => api.hubs(), []);

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div>
            <span className="eyebrow">Chicago · Detroit · Atlanta · Dallas · Seattle</span>
            <h1 id="hero-title">Send and track parcels across the United States</h1>
            <p>
              Book online in two minutes, drop off at a hub, and follow your parcel every step of
              the way.
            </p>
            <TrackForm />
            <div className="hero__actions">
              <Link to="/send" className="button">
                Send a parcel
              </Link>
              <Link to="/hubs" className="button button--secondary">
                Find a hub
              </Link>
            </div>
          </div>
          <HeroIllustration />
        </div>
      </section>

      <section className="section" aria-labelledby="services-title">
        <div className="container">
          <span className="eyebrow">Our services</span>
          <h2 id="services-title">Delivery that keeps you informed</h2>
          <ul className="grid grid--3 plain-list">
            {SERVICES.map((s) => (
              <li key={s.title} className="card service">
                <span className="service__icon">
                  <Icon name={s.icon} />
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="how-title">
        <div className="container">
          <span className="eyebrow">How it works</span>
          <h2 id="how-title">Three steps from your door to theirs</h2>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="hubs-title">
        <div className="container">
          <span className="eyebrow">Our hubs</span>
          <h2 id="hubs-title">Five hubs, one network</h2>
          {hubs.status === 'loading' && <Loading label="Loading hubs" />}
          {hubs.status === 'error' && (
            <ErrorState
              title="We could not load our hubs"
              error={hubs.error}
              onRetry={hubs.retry}
            />
          )}
          {hubs.status === 'success' && (
            <ul className="hub-chips plain-list">
              {hubs.data.map((hub) => (
                <li key={hub.code}>
                  <Link to="/hubs" className="hub-chip">
                    <strong>{hub.code}</strong> {hub.city}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
