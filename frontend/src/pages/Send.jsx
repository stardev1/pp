import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ErrorState } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { formatDate, usd } from '../lib/constants.js';
import { useApi } from '../lib/useApi.js';
import { parseWeight, validateSendForm } from '../lib/validation.js';

const FIELD_ORDER = [
  'senderName',
  'senderPhone',
  'recipientName',
  'recipientPhone',
  'from',
  'to',
  'weightKg',
];

function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          <span className="visually-hidden">Error: </span>
          {error}
        </span>
      )}
      {children}
    </div>
  );
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Shows a live price once the route and weight make sense.
function QuotePanel({ from, to, weightKg, service }) {
  const ready = from && to && from !== to && weightKg >= 0.1 && weightKg <= 50;
  const quote = useApi(
    () => (ready ? api.quote({ from, to, weightKg, service }) : Promise.resolve(null)),
    [from, to, weightKg, service, ready],
  );

  return (
    <aside className="card quote-card" aria-live="polite" aria-labelledby="quote-title">
      <h2 id="quote-title" className="h3">
        Your price
      </h2>
      {!ready && <p className="muted">Choose both hubs and a weight to see your price.</p>}
      {ready && quote.status === 'loading' && <p className="muted">Working out your price...</p>}
      {ready && quote.status === 'error' && <p className="field-error">{quote.error.message}</p>}
      {ready && quote.status === 'success' && quote.data && (
        <>
          <p className="price" data-testid="price">
            {usd(quote.data.priceCents)}
          </p>
          <p>
            {quote.data.bandLabel}. Expected by{' '}
            <strong>{formatDate(addDays(quote.data.etaDays))}</strong>.
          </p>
        </>
      )}
    </aside>
  );
}

export default function Send() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const summaryRef = useRef(null);
  const hubs = useApi(() => api.hubs(), []);

  const [values, setValues] = useState({
    senderName: '',
    senderPhone: '',
    recipientName: '',
    recipientPhone: '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    weightKg: '',
    service: 'standard',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  function showErrors(found) {
    setErrors(found);
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    const found = validateSendForm(values);
    if (Object.keys(found).length > 0) return showErrors(found);

    setSubmitting(true);
    try {
      const result = await api.createShipment({
        ...values,
        weightKg: parseWeight(values.weightKg),
      });
      navigate(`/track/${result.trackingCode}?new=1`);
    } catch (err) {
      if (err.details?.length > 0) {
        showErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      } else {
        setFormError(err);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const errorList = FIELD_ORDER.filter((f) => errors[f]);
  const props = (id, hint) => ({
    id,
    name: id,
    value: values[id],
    onChange: (e) => update(id, e.target.value),
    'aria-invalid': errors[id] ? 'true' : undefined,
    'aria-describedby':
      [hint && `${id}-hint`, errors[id] && `${id}-error`].filter(Boolean).join(' ') || undefined,
  });
  const hubOptions = (hubs.data ?? []).map((h) => (
    <option key={h.code} value={h.code}>
      {h.city} ({h.code})
    </option>
  ));

  return (
    <>
      <div className="page-header">
        <div className="container">
          <span className="eyebrow">Send a parcel</span>
          <h1>Book a delivery</h1>
          <p>Tell us who it is from, who it is for and how heavy it is.</p>
        </div>
      </div>
      <section className="section">
        <div className="container form-layout">
          <form className="card form-card" onSubmit={handleSubmit} noValidate>
            {errorList.length > 0 && (
              <div className="error-summary" tabIndex={-1} ref={summaryRef} role="alert">
                <h2>Please fix the following</h2>
                <ul>
                  {errorList.map((field) => (
                    <li key={field}>
                      <a href={`#${field}`}>{errors[field]}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {formError && <ErrorState title="We could not book your parcel" error={formError} />}

            <div className="form-section">
              <h2>Sender</h2>
              <div className="two-col">
                <Field id="senderName" label="Sender's full name" error={errors.senderName}>
                  <input type="text" autoComplete="name" {...props('senderName')} />
                </Field>
                <Field id="senderPhone" label="Sender's phone" error={errors.senderPhone}>
                  <input type="tel" autoComplete="tel" {...props('senderPhone')} />
                </Field>
              </div>
            </div>

            <div className="form-section">
              <h2>Recipient</h2>
              <div className="two-col">
                <Field
                  id="recipientName"
                  label="Recipient's full name"
                  error={errors.recipientName}
                >
                  <input type="text" {...props('recipientName')} />
                </Field>
                <Field id="recipientPhone" label="Recipient's phone" error={errors.recipientPhone}>
                  <input type="tel" {...props('recipientPhone')} />
                </Field>
              </div>
            </div>

            <div className="form-section">
              <h2>Parcel</h2>
              <div className="two-col">
                <Field id="from" label="From hub" error={errors.from}>
                  <select {...props('from')}>
                    <option value="">Choose a hub</option>
                    {hubOptions}
                  </select>
                </Field>
                <Field id="to" label="To hub" error={errors.to}>
                  <select {...props('to')}>
                    <option value="">Choose a hub</option>
                    {hubOptions}
                  </select>
                </Field>
              </div>
              <div className="two-col">
                <Field
                  id="weightKg"
                  label="Weight (kg)"
                  hint="Between 0.1 kg and 50 kg."
                  error={errors.weightKg}
                >
                  <input type="text" inputMode="decimal" {...props('weightKg', true)} />
                </Field>
                <fieldset className="field">
                  <legend>Service</legend>
                  <div className="choice-row">
                    {['standard', 'express'].map((s) => (
                      <label key={s} className="choice" htmlFor={`service-${s}`}>
                        <input
                          type="radio"
                          id={`service-${s}`}
                          name="service"
                          value={s}
                          checked={values.service === s}
                          onChange={() => update('service', s)}
                        />
                        {s === 'standard' ? 'Standard' : 'Express'}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
              <div>
                <button type="submit" className="button" disabled={submitting}>
                  {submitting ? 'Booking...' : 'Book delivery'}
                </button>
              </div>
            </div>
          </form>

          <QuotePanel
            from={values.from}
            to={values.to}
            weightKg={parseWeight(values.weightKg)}
            service={values.service}
          />
        </div>
      </section>
    </>
  );
}
