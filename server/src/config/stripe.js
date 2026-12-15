import Stripe from 'stripe';

let client;

// Created on first use so the rest of the API still runs without Stripe keys.
// Returns null when STRIPE_SECRET_KEY is not configured.
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}
