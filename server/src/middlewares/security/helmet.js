import helmet from 'helmet';

// JSON API only: Helmet defaults (strict CSP, nosniff, frameguard, HSTS...) are what we want.
// The browser reads responses through CORS, so cross-origin resource policy must allow it.
export default helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
});
