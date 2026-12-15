# CarShop — Car Ecommerce Platform (Project 8: Ecommerce web application v2)

A car ecommerce platform built per the Project 8 specification: a **Next.js 16 (App Router)**
frontend consuming our own **Express 5 + MongoDB (Mongoose)** REST API. Users browse and
search cars, manage a cart stored in `localStorage`, authenticate with a **JWT stored in an
httpOnly cookie**, and pay for orders with **Stripe Checkout**. Admins manage the catalogue and orders from an
`/admin` dashboard.

## Architecture

```
Browser                      Next.js 16 (client/)                Express 5 API (server/)     MongoDB
────────                     ─────────────────────────           ───────────────────────     ───────
React Client Components      Server Components                   express.Router modules      car_ecommerce db
(Context: Auth + Cart)  -->  + Route Handlers (thin proxy)  -->  + Mongoose models       -->  products
localStorage cart            httpOnly `token` cookie               /api/products               users
                             src/proxy.ts (route guard)          /api/auth                    orders
                                                                 /api/orders
                                                                 /api/admin
```

**Why two layers?** The JWT is issued by Express but stored by the Next.js Route Handlers
in an `httpOnly` cookie — client-side JS can never read the token. Client Components call
same-origin Route Handlers (`/api/auth/*`, `/api/orders`, `/api/admin/[...path]`), which
forward the request to Express with `Authorization: Bearer <token>`.

## Repository layout

```
car-ecommerce/
├── client/                     # Next.js 16 App Router frontend
│   ├── src/
│   │   ├── proxy.ts            # route guard for /admin/* and /orders (Next 16 "proxy")
│   │   ├── app/
│   │   │   ├── page.tsx        # landing page
│   │   │   ├── products/page.tsx            # dynamic Server Component, search/filter/pagination
│   │   │   ├── products/[id]/page.tsx       # SSG + generateStaticParams + revalidate=60
│   │   │   ├── cart/page.tsx                # client page: quantities, totals, checkout
│   │   │   ├── login/  register/            # auth forms (client components)
│   │   │   ├── orders/page.tsx              # customer order history
│   │   │   ├── admin/page.tsx               # dashboard: products table + all orders
│   │   │   ├── admin/add-product/           # ProductForm (create)
│   │   │   ├── admin/edit-product/[id]/     # ProductForm (update)
│   │   │   └── api/                         # Route Handlers = thin proxy to Express
│   │   │       ├── auth/{login,register,logout,me}/route.ts
│   │   │       ├── products/route.ts
│   │   │       ├── orders/route.ts
│   │   │       └── admin/[...path]/route.ts
│   │   ├── components/         # Navbar, ProductCard, ProductFilters, ProductForm, AddToCartButton
│   │   ├── context/            # AuthContext, CartContext (React Context API, per spec)
│   │   └── lib/api.ts          # shared types + helpers (API_URL, euro())
│   ├── .env.example
│   └── next.config.ts
├── client-react/               # React (Vite) version of the storefront, same API
├── server/                     # Express 5 REST API
│   └── src/
│       ├── app.js              # exported separately from server.js (Supertest-friendly)
│       ├── server.js           # connectDB + listen
│       ├── config/db.js        # Mongoose connection
│       ├── models/             # User, Product, Order schemas
│       ├── routes/             # auth, products, orders, admin (express.Router modules)
│       ├── middleware/         # authenticateToken/requireAdmin, errorHandler, validate
│       └── data/seed.js        # demo data: 12 cars, admin + customer accounts
└── docs/DOCUMENTATION.md       # this file
```

## Data model (MongoDB / Mongoose)

- **User**: `name`, `email` (unique), `passwordHash` (bcryptjs), `role: customer|admin`.
  Passwords are hashed before save; `toSafeJSON()` strips the hash from responses.
- **Product** (a car): `name`, `brand`, `price` (**euro cents**, avoids float rounding),
  `description`, `image` (URL), `stock`, `category`, `year`, `fuel`, `mileage`.
  Text index on name/brand/description powers `?search=`; compound index on
  category+price for filters.
- **Order**: `user` ref, `items[]` (product ref, name, **price snapshot**, quantity),
  `total` (cents, computed server-side), `status` (pending→paid→shipped→delivered|cancelled),
  `stripeSessionId`, `stripePaymentIntentId`, `paidAt`.

## API endpoints

Base URL: `http://localhost:4000`. Consistent JSON shape: `{ "success": true, ... }` or
`{ "success": false, "message": "..." }`.

| Method | Path | Auth | Body / Query | Success | Errors |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | – | `{name,email,password}` | 201 `{user,token}` | 400, 409 |
| POST | `/api/auth/login` | – | `{email,password}` | 200 `{user,token}` | 400, 401 |
| GET | `/api/auth/me` | Bearer | – | 200 `{user}` | 401 |
| GET | `/api/products` | – | `?search&category&minPrice&maxPrice&inStock&sort&page&limit` | 200 `{items,page,total,totalPages}` | – |
| GET | `/api/products/categories` | – | – | 200 `{categories}` | – |
| GET | `/api/products/:id` | – | – | 200 `{product}` | 400, 404 |
| POST | `/api/orders` | Bearer | `{items:[{productId,quantity}]}` | 201 `{order,checkoutUrl}` | 400, 401, 404, 409, 502, 503 |
| POST | `/api/orders/:id/cancel` | Bearer | – | 200 `{order}` | 400, 401, 404, 409 |
| POST | `/api/stripe/webhook` | Stripe signature | Stripe event | 200 | 400, 503 |
| GET | `/api/orders/mine` | Bearer | – | 200 `{orders}` | 401 |
| POST | `/api/admin/products` | Admin | product fields | 201 `{product}` | 400, 401, 403 |
| PUT | `/api/admin/products/:id` | Admin | product fields | 200 `{product}` | 400, 401, 403, 404 |
| DELETE | `/api/admin/products/:id` | Admin | – | 204 | 400, 401, 403, 404 |
| GET | `/api/admin/orders` | Admin | – | 200 `{orders}` | 401, 403 |
| PATCH | `/api/admin/orders/:id` | Admin | `{status}` | 200 `{order}` | 400, 401, 403, 404, 409 |

Key behaviours:

- **Prices/totals are computed only on the server.** The browser sends productIds +
  quantities; Express re-reads prices from MongoDB.
- **Stock is decremented atomically** at checkout (`findOneAndUpdate` with
  `stock: {$gte: qty}`); insufficient stock → **409 Conflict**.
- **Roles enforced server-side**: `/api/admin/*` requires JWT + `role: 'admin'` →
  **403 Forbidden** for customers, **401** unauthenticated.
- **Rate limiting** on all `/api` routes (`express-rate-limit`, 300 req / 15 min). The Stripe
  webhook has its own limit of 300 req / minute; Stripe retries events that receive a 429.
- Helmet, CORS restricted to `CLIENT_ORIGIN` and `REACT_CLIENT_ORIGIN`, `express.json({ limit: '100kb' })`,
  centralised 404/500 error middleware.

## Payments (Stripe Checkout)

1. `POST /api/orders` reserves the stock, creates a `pending` order and returns the URL of a
   Stripe-hosted payment page. Card details never reach this application.
2. Stripe calls `POST /api/stripe/webhook`. After checking the signature, the API marks the
   order `paid`. The success page only displays the status; it never sets it.
3. If the customer leaves the page, the payment fails, or 31 minutes pass, the order becomes
   `cancelled` and the stock is restored.

Webhook events to enable: `checkout.session.completed`, `checkout.session.expired`,
`checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`.

Refunds are made in the Stripe Dashboard and do not change the order status.

Local testing: run `stripe listen --forward-to localhost:4000/api/stripe/webhook`, put the
`whsec_...` value it prints in `server/.env`, restart the API, and pay with card
`4242 4242 4242 4242`, any future expiry date and any CVC.

Server tests: `cd server && npm test` (in-memory MongoDB, Stripe calls mocked).

### Deploying on Render

| Service | Variable | Value |
|---|---|---|
| API | `STRIPE_SECRET_KEY` | Restricted key with write access to Checkout Sessions |
| API | `STRIPE_WEBHOOK_SECRET` | Signing secret of the endpoint `https://<api-host>/api/stripe/webhook` |
| API | `CLIENT_ORIGIN` | Public URL of the frontend, without a trailing slash |
| API | `REACT_CLIENT_ORIGIN` | Public URL of the React version, only if it is deployed |
| API | `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` | As in local development, with a strong secret |
| Frontend | `API_URL` | Public URL of the API |
| React frontend | `VITE_API_URL` | Public URL of the API, set before building |

No publishable key is needed, because the payment page is hosted by Stripe.

## Rendering strategy (per spec)

- `/products` — **dynamic Server Component** (`force-dynamic`), fetches with
  `cache: 'no-store'` so stock/filters are always fresh; filters are a plain
  `<form method="GET">` (works without client JS); server-side pagination.
- `/products/[id]` — **SSG + ISR**: `generateStaticParams()` pre-renders all product
  pages at build, `export const revalidate = 60` refreshes them every 60 s.
- `/cart`, `/login`, `/register`, `/admin` — Client Components using Context.
- `src/proxy.ts` — Next.js 16 "proxy" (renamed middleware) redirects unauthenticated
  users away from `/admin/*` and `/orders` (optimistic check; real auth is on Express).

## Environment variables

`server/.env`:
```
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/car_ecommerce
JWT_SECRET=change-me-in-production
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:3000
STRIPE_SECRET_KEY=rk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```
`client/.env.local` (server-side only, no `NEXT_PUBLIC_` prefix — never exposed):
```
API_URL=http://localhost:4000
```

## Installation & run

```bash
# 1. MongoDB must be running locally (or set MONGO_URI to Atlas)
cd server
npm install
npm run seed     # creates admin@cars.local/admin123 + user@cars.local/user123 + 12 cars
npm start        # API on :4000   (npm run dev for --watch)

# 2. in a second terminal
cd client
npm install
npm run dev      # Next.js on :3000  (or npm run build && npm start)
```

Open http://localhost:3000 — login as `admin@cars.local / admin123` to reach `/admin`,
or register a new customer account.

## React (v1) and Next.js (v2) performance

`client-react/` is a React 19 + Vite single-page application with the same pages, components
and API as the Next.js client. It was built for this comparison, so the differences come from
how the pages are rendered and not from a different design.

| | React (v1) | Next.js (v2) |
|---|---|---|
| First HTML response | Empty page, filled in by JavaScript | Complete page content |
| Product data | Loaded by the browser after the JavaScript runs | Loaded on the server |
| Images in `/public` | Original file | Resized by `next/image` |
| JWT storage | `localStorage` (readable by scripts) | `httpOnly` cookie (not readable by scripts) |

### Method

Lighthouse 13.8.0, default mobile settings (simulated slow 4G and a slower CPU), headless
Microsoft Edge 159. Production builds of both clients ran on the same Windows computer with the
same local API and seeded database on 15 December 2026. Each page was measured 5 times,
alternating between the clients. The tables show the median.

### Results

| Page | LCP React | LCP Next.js | Performance React | Performance Next.js | SEO React | SEO Next.js |
|---|---|---|---|---|---|---|
| `/` | 3.39 s | **1.47 s** | 81 | **87** | 100 | 100 |
| `/products` | **0.77 s** | 0.97 s | **95** | 92 | 100 | 100 |
| `/products/:id` | 3.43 s | **2.94 s** | 89 | **92** | 100 | 100 |

| Page | Total blocking time React | Total blocking time Next.js | JavaScript React | JavaScript Next.js |
|---|---|---|---|---|
| `/` | **369 ms** | 532 ms | **97 KB** | 154 KB |
| `/products` | **256 ms** | 352 ms | **97 KB** | 157 KB |
| `/products/:id` | **196 ms** | 203 ms | **97 KB** | 155 KB |

### What the results mean

- **Home and product pages load their main content faster in Next.js.** The main image is
  already in the HTML, so the browser requests it immediately. In React, the browser must first
  run the JavaScript, and on the product page also wait for the API. `next/image` also reduces the
  size of the home page image.
- **React is slightly faster on `/products`.** There, the LCP element is text: the page title in
  React and the photo note in Next.js. React shows the title before the cars have loaded, so this
  LCP does not include the wait for the car list.
- **React downloads less JavaScript and blocks the page for less time**, because Next.js also
  sends its own runtime.
- **The SEO scores are equal**, but Lighthouse runs JavaScript before checking a page. Crawlers and
  link previews that do not run JavaScript see the car details only in the Next.js version.

Limits: these are local results, without real network distance. LCP varied between runs: on `/`,
React ranged from 2.93 to 3.70 s and Next.js from 1.45 to 2.60 s; on `/products`, one Next.js run
took 3.00 s. Small differences in the performance score are therefore not significant.

### Repeating the measurement

Start the API, then build and start both clients:

```bash
cd client && npm run build && npm start          # http://localhost:3000
cd client-react && npm run build && npm start    # http://localhost:5173
npx lighthouse http://localhost:3000/products --view
npx lighthouse http://localhost:5173/products --view
```

Do not measure `npm run dev`: development builds are much slower.

## Spec coverage notes

- Context API for auth + cart (localStorage cart synced to the DB at checkout). ✓
- Pages `/products`, `/products/[id]`, `/cart`, `/login`, `/admin/add-product` +
  extras `/register`, `/orders`, `/admin`, `/admin/edit-product/[id]`. ✓
- Search by name, category filter, price range, in-stock filter, server-side pagination. ✓
- Admin dashboard: add / edit / delete products, view all orders, update order status. ✓
- Challenges covered: MongoDB persistence, `authenticateToken`/`requireAdmin`,
  admin dashboard, `express-rate-limit`, `generateStaticParams`, server-side pagination.
- The Lighthouse comparison is in "React (v1) and Next.js (v2) performance". ✓

## Dependencies

- server: express 5, mongoose, bcryptjs, jsonwebtoken, cors, helmet, dotenv, express-rate-limit, stripe
- client-react: react 19, react-router, vite, tailwindcss 4, serve
- client: next 16, react 19, tailwindcss 4 (installed via create-next-app)
