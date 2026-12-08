import { Link, useParams, useSearchParams } from 'react-router';
import { ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { STATUS_LABELS, formatDate, formatDateTime, usd } from '../lib/constants.js';
import { useApi } from '../lib/useApi.js';
import { TrackForm } from './Home.jsx';

function ShipmentDetails({ code, isNew }) {
  const shipment = useApi(() => api.shipment(code), [code]);

  if (shipment.status === 'loading') return <Loading label="Loading your parcel" count={1} />;
  if (shipment.status === 'error') {
    return (
      <ErrorState
        title={
          shipment.error?.status === 404 ? 'We could not find that parcel' : 'Something went wrong'
        }
        error={shipment.error}
        onRetry={shipment.error?.status === 404 ? undefined : shipment.retry}
      />
    );
  }

  const s = shipment.data;
  return (
    <div className="shipment">
      {isNew && (
        <div className="notice notice--success" role="status">
          <strong>Booked.</strong> Take your parcel to the {s.fromCity} hub and quote this tracking
          code.
        </div>
      )}
      <div className="shipment__head">
        <div>
          <p className="muted">Tracking code</p>
          <p className="code" data-testid="tracking-code">
            {s.trackingCode}
          </p>
        </div>
        <span className={`status-pill status-pill--${s.status}`}>{STATUS_LABELS[s.status]}</span>
      </div>

      <dl className="summary-list">
        <dt>Route</dt>
        <dd>
          {s.fromCity} ({s.fromCode}) to {s.toCity} ({s.toCode})
        </dd>
        <dt>From / to</dt>
        <dd>
          {s.senderFirstName} to {s.recipientFirstName}
        </dd>
        <dt>Service</dt>
        <dd>{s.service === 'express' ? 'Express' : 'Standard'}</dd>
        <dt>Weight</dt>
        <dd>{s.weightKg} kg</dd>
        <dt>Price</dt>
        <dd>{usd(s.priceCents)}</dd>
        <dt>Expected by</dt>
        <dd>{formatDate(s.etaDate)}</dd>
      </dl>

      <h2 className="h3">Timeline</h2>
      <ol className="timeline">
        {s.events
          .slice()
          .reverse()
          .map((e, i) => (
            <li
              key={`${e.status}-${i}`}
              className={i === 0 ? 'timeline__item is-latest' : 'timeline__item'}
            >
              <strong>{STATUS_LABELS[e.status] ?? e.status}</strong>
              <span className="muted">
                {formatDateTime(e.at)}
                {e.city ? ` · ${e.city}` : ''}
              </span>
              {e.note && <span>{e.note}</span>}
            </li>
          ))}
      </ol>
    </div>
  );
}

export default function Track() {
  const { code } = useParams();
  const [params] = useSearchParams();

  return (
    <>
      <div className="page-header">
        <div className="container">
          <span className="eyebrow">Track a parcel</span>
          <h1>Where is my parcel?</h1>
          <p>
            Enter the tracking code you got when you booked, for example{' '}
            <span className="nowrap">PP-7K2M9QXA</span>.
          </p>
        </div>
      </div>
      <section className="section">
        <div className="container narrow">
          <TrackForm key={code} initial={code ?? ''} autoFocus={!code} />
          {code && <ShipmentDetails code={code} isNew={params.get('new') === '1'} />}
          {!code && (
            <p className="muted">
              No code yet? <Link to="/send">Send a parcel</Link> to get one.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
