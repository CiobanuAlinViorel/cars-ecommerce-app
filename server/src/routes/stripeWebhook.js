import { getStripe } from '../config/stripe.js';
import { markOrderPaid, releaseOrder } from '../services/payments.js';

// POST /api/stripe/webhook -> called by Stripe, not by the browser.
// This is the only place where a payment marks an order as paid: customers can
// close the tab before reaching the success page, or open that page unpaid.
// Needs the raw request body, because the signature covers the exact bytes.
export async function stripeWebhook(req, res, next) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret)
    return res.status(503).json({ success: false, message: 'Stripe webhook is not configured' });

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], secret);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid Stripe signature' });
  }

  try {
    const session = event.data.object;
    // Ignore sessions created outside this shop (e.g. Payment Links).
    if (event.type.startsWith('checkout.session.') && session.metadata?.orderId) {
      switch (event.type) {
        case 'checkout.session.completed':
        case 'checkout.session.async_payment_succeeded':
          // Delayed methods complete while still unpaid; success arrives later.
          if (session.payment_status !== 'unpaid') await markOrderPaid(session);
          break;
        case 'checkout.session.async_payment_failed':
        case 'checkout.session.expired':
          await releaseOrder(session.metadata.orderId);
          break;
      }
    }
    res.json({ received: true });
  } catch (err) {
    next(err); // 500 -> Stripe retries the event
  }
}
