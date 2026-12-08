import { Link } from 'react-router';
import { Icon } from '../components/Icons.jsx';
import { ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';

export default function Hubs() {
  const hubs = useApi(() => api.hubs(), []);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <span className="eyebrow">Our hubs</span>
          <h1>Hubs and opening hours</h1>
          <p>
            Drop off and collect parcels at any of our five hubs. All hubs are closed on Sundays.
          </p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {hubs.status === 'loading' && <Loading label="Loading hubs" />}
          {hubs.status === 'error' && (
            <ErrorState
              title="We could not load our hubs"
              error={hubs.error}
              onRetry={hubs.retry}
            />
          )}
          {hubs.status === 'success' && (
            <div className="grid grid--3">
              {hubs.data.map((hub) => (
                <article key={hub.code} className="card hub-card">
                  <span className="hub-card__code">{hub.code}</span>
                  <h2>{hub.name}</h2>
                  <p className="muted">{hub.region}</p>
                  <dl>
                    <div>
                      <dt>
                        <Icon name="pin" size={16} /> Address
                      </dt>
                      <dd>{hub.address}</dd>
                    </div>
                    <div>
                      <dt>
                        <Icon name="clock" size={16} /> Opening hours
                      </dt>
                      <dd>{hub.hours}</dd>
                    </div>
                    <div>
                      <dt>
                        <Icon name="phone" size={16} /> Phone (fictional)
                      </dt>
                      <dd>
                        <a href={`tel:${hub.phone.replace(/\s/g, '')}`}>{hub.phone}</a>
                      </dd>
                    </div>
                  </dl>
                  <p>
                    <Link to={`/send?from=${hub.code}`}>Send from {hub.city}</Link>
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
