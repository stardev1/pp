// Shared loading, empty and error states.
import { EmptyIllustration } from './Icons.jsx';

export function Loading({ label = 'Loading', count = 3 }) {
  return (
    <div role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      <div className="grid grid--3" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="skeleton" />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', error, onRetry }) {
  return (
    <div className="status status--error" role="alert">
      <h2>{title}</h2>
      <p>{error?.message ?? 'Please try again in a moment.'}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="status" role="status">
      <EmptyIllustration />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
