// Inline SVG icons and illustrations. No photos, no licensed images.
// Decorative graphics use aria-hidden so screen readers skip them.

const paths = {
  box: (
    <>
      <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" />
      <path d="M3 7.5 12 12l9-4.5M12 12v9" />
    </>
  ),
  truck: (
    <>
      <path d="M2 6h11v10H2zM13 9h4l4 4v3h-8" />
      <circle cx="6" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  pin: (
    <>
      <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  shield: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
};

export function Icon({ name, size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="10" fill="#14213d" />
      <path d="M10 14 20 9l10 5v12l-10 5-10-5z" fill="#f4a100" />
      <path d="M10 14l10 5 10-5M20 19v12" fill="none" stroke="#14213d" strokeWidth="2" />
    </svg>
  );
}

export function HeroIllustration() {
  return (
    <svg viewBox="0 0 480 380" role="img" aria-labelledby="hero-art-title">
      <title id="hero-art-title">
        Illustration of a delivery van carrying parcels between cities
      </title>
      <rect x="20" y="30" width="440" height="320" rx="28" fill="#f1f4fa" />
      {/* Route line with city pins */}
      <path
        d="M70 120 C 160 60, 250 170, 330 100 S 420 90, 430 80"
        fill="none"
        stroke="#2b4a80"
        strokeWidth="4"
        strokeDasharray="10 10"
        strokeLinecap="round"
      />
      <g fill="#14213d">
        <circle cx="70" cy="120" r="10" />
        <circle cx="330" cy="100" r="10" />
      </g>
      <g fill="#f4a100">
        <circle cx="70" cy="120" r="4" />
        <circle cx="330" cy="100" r="4" />
      </g>
      {/* Van */}
      <g transform="translate(110 200)">
        <rect x="0" y="0" width="170" height="90" rx="10" fill="#14213d" />
        <path d="M170 25h50l40 35v30h-90z" fill="#1d3461" />
        <path d="M182 35h36l26 24h-62z" fill="#dde4f2" />
        <rect x="18" y="18" width="70" height="20" rx="4" fill="#f4a100" />
        <circle cx="45" cy="98" r="18" fill="#161b26" />
        <circle cx="45" cy="98" r="7" fill="#dde4f2" />
        <circle cx="215" cy="98" r="18" fill="#161b26" />
        <circle cx="215" cy="98" r="7" fill="#dde4f2" />
      </g>
      {/* Parcels */}
      <g>
        <rect x="350" y="230" width="70" height="60" rx="6" fill="#f4a100" />
        <path d="M350 250h70M385 230v20" stroke="#8a5a00" strokeWidth="3" />
        <rect x="365" y="190" width="45" height="40" rx="5" fill="#ffd98a" />
        <path d="M365 203h45M387 190v13" stroke="#8a5a00" strokeWidth="3" />
      </g>
      <path d="M60 318h360" stroke="#d9dee8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyIllustration() {
  return (
    <svg width="96" height="72" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
      <rect x="8" y="10" width="80" height="54" rx="10" fill="#f1f4fa" />
      <path d="M30 26 48 18l18 8v20l-18 8-18-8z" fill="none" stroke="#2b4a80" strokeWidth="3" />
    </svg>
  );
}
