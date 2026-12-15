import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import { stripeWebhook } from './routes/stripeWebhook.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// The app is exported separately from server.js so it can be
// imported by Supertest in unit tests without opening a port.
const app = express();

app.use(helmet());
// Registered before express.json() (the signature check needs the raw body) and
// before the rate limiter (Stripe sends every event from a few IP addresses).
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json({ limit: '100kb' }));

// CORS is restricted to the Next.js frontend origin. Credentials are allowed
// because the client may forward the auth cookie.
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);

// Rate limiting to prevent abuse of the API (challenge requirement).
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, try again later' },
  })
);

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
