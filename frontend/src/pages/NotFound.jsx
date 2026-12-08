import { Link } from 'react-router';

export default function NotFound() {
  return (
    <section className="section">
      <div className="container confirmation">
        <span className="eyebrow">Page not found</span>
        <h1>We could not find that page</h1>
        <p>The link may be old, or the address may have a typo.</p>
        <Link to="/" className="button">
          Go to the home page
        </Link>
      </div>
    </section>
  );
}
