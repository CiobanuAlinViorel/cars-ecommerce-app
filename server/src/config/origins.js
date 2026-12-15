// Frontends that may call this API from a browser: the Next.js app and,
// optionally, the React (Vite) app. Trailing slashes are removed because
// browsers never send them in the Origin header.
const trim = (url) => url.replace(/\/+$/, '');

export const CLIENT_ORIGIN = trim(process.env.CLIENT_ORIGIN || 'http://localhost:3000');

const reactOrigin =
  process.env.REACT_CLIENT_ORIGIN ||
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173');

export const ALLOWED_ORIGINS = [CLIENT_ORIGIN, ...(reactOrigin ? [trim(reactOrigin)] : [])];

// Where Stripe sends the customer back: the frontend they came from. The
// Next.js app calls the API from its server, so it sends no Origin header.
export const returnOrigin = (origin) => (ALLOWED_ORIGINS.includes(origin) ? origin : CLIENT_ORIGIN);
