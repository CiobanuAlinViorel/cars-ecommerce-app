import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { getStripe } from '../config/stripe.js';

// Stripe's minimum Checkout lifetime is 30 minutes; the extra minute absorbs
// clock differences. Stock stays reserved until the session is paid or expires.
const SESSION_LIFETIME_SECONDS = 31 * 60;

export async function restoreStock(items) {
  for (const { product, quantity } of items)
    await Product.updateOne({ _id: product }, { $inc: { stock: quantity } });
}

export function createCheckoutSession(order) {
  const clientUrl = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '');
  return getStripe().checkout.sessions.create({
    mode: 'payment',
    line_items: order.items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: 'eur',
        unit_amount: item.price,
        product_data: { name: item.name },
      },
    })),
    client_reference_id: String(order._id),
    metadata: { orderId: String(order._id) },
    integration_identifier: 'carshop_checkout_qmzvhtkw',
    expires_at: Math.floor(Date.now() / 1000) + SESSION_LIFETIME_SECONDS,
    success_url: `${clientUrl}/orders?placed=${order._id}`,
    cancel_url: `${clientUrl}/cart?cancelled=${order._id}`,
  });
}

// The status filter makes both transitions below safe to repeat: Stripe can
// deliver the same event more than once, and stock must only be restored once.
export async function releaseOrder(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'pending' },
    { status: 'cancelled' },
    { new: true }
  );
  if (order) await restoreStock(order.items);
  return order;
}

export async function markOrderPaid(session) {
  const orderId = session.metadata?.orderId;
  const paidOrder = await Order.findOneAndUpdate(
    { _id: orderId, paidAt: null, status: { $ne: 'cancelled' } },
    { paidAt: new Date(), stripePaymentIntentId: session.payment_intent }
  );
  if (!paidOrder) {
    const order = await Order.findById(orderId);
    if (!order?.paidAt)
      console.error(`Stripe session ${session.id} was paid but order ${orderId} is missing or cancelled - refund it in Stripe`);
    return;
  }
  // Keep a later status if an admin already moved the order forward.
  await Order.updateOne({ _id: orderId, status: 'pending' }, { status: 'paid' });
}

// Closes the Stripe page before releasing the stock, so a cancelled order can
// no longer be paid. Returns null if the customer has already submitted payment.
export async function cancelUnpaidOrder(order) {
  if (order.stripeSessionId) {
    const { sessions } = getStripe().checkout;
    try {
      await sessions.expire(order.stripeSessionId);
    } catch (err) {
      const session = await sessions.retrieve(order.stripeSessionId);
      if (session.status === 'complete') return null;
      if (session.status !== 'expired') throw err;
    }
  }
  return releaseOrder(order._id);
}
