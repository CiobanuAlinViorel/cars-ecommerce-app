import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { authenticateToken } from '../middleware/auth.js';
import { badRequest } from '../middleware/validate.js';
import { returnOrigin } from '../config/origins.js';
import { getStripe } from '../config/stripe.js';
import { cancelUnpaidOrder, createCheckoutSession, releaseOrder, restoreStock } from '../services/payments.js';

// Largest EUR amount (in cents) that Stripe accepts for one payment.
const MAX_PAYMENT = 99999999;

const router = Router();
router.use(authenticateToken);

// POST /api/orders { items: [{ productId, quantity }] }
// The cart contents arrive from the client (localStorage). Prices and totals are
// re-read from the DB and computed on the server - the browser is never trusted.
// Stock is decremented atomically; insufficient stock -> 409 Conflict.
// The response contains the Stripe Checkout URL where the customer pays.
router.post('/', async (req, res, next) => {
  const orderItems = [];
  let order;
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || !items.length)
      return badRequest(res, 'items must be a non-empty array');

    for (const item of items) {
      if (!mongoose.isValidObjectId(item?.productId) || !Number.isInteger(item.quantity) || item.quantity < 1)
        return badRequest(res, 'Each item needs a valid productId and a quantity >= 1');
    }
    if (!getStripe())
      return res.status(503).json({ success: false, message: 'Online payment is not available right now' });

    // A customer who left an earlier payment page gets that reservation back
    // first, otherwise it could block them from buying the last car in stock.
    const abandoned = await Order.find({
      user: req.user._id,
      status: 'pending',
      stripeSessionId: { $exists: true },
    });
    for (const previous of abandoned) await cancelUnpaidOrder(previous);

    let total = 0;

    for (const { productId, quantity } of items) {
      // Atomic stock decrement: only succeeds if enough stock remains.
      const product = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!product) {
        await restoreStock(orderItems.splice(0));
        const existing = await Product.findById(productId);
        if (!existing)
          return res.status(404).json({ success: false, message: `Product ${productId} not found` });
        return res.status(409).json({
          success: false,
          message: `Insufficient stock for "${existing.name}" (available: ${existing.stock})`,
        });
      }
      orderItems.push({ product: product._id, name: product.name, price: product.price, quantity });
      total += product.price * quantity;
    }

    if (total > MAX_PAYMENT) {
      await restoreStock(orderItems.splice(0));
      return badRequest(res, 'Online payments are limited to €999,999.99 per order. Please order fewer vehicles.');
    }

    order = await Order.create({ user: req.user._id, items: orderItems, total });
    const session = await createCheckoutSession(order, returnOrigin(req.get('origin')));
    order.stripeSessionId = session.id;
    await order.save();
    res.status(201).json({ success: true, order, checkoutUrl: session.url });
  } catch (err) {
    try {
      if (order) await releaseOrder(order._id);
      else await restoreStock(orderItems);
    } catch (releaseError) {
      console.error('Could not release reserved stock:', releaseError);
    }
    if (err.type?.startsWith('Stripe')) {
      console.error('Stripe error:', err.type, err.message);
      return res.status(502).json({ success: false, message: 'We could not start the payment. Please try again.' });
    }
    next(err);
  }
});

// POST /api/orders/:id/cancel -> customer left the Stripe page without paying
router.post('/:id/cancel', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return badRequest(res, 'Invalid order id');
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.status === 'cancelled') return res.json({ success: true, order });

    const cancelled =
      order.status === 'pending' && order.stripeSessionId ? await cancelUnpaidOrder(order) : null;
    if (!cancelled)
      return res.status(409).json({ success: false, message: 'This order can no longer be cancelled' });
    res.json({ success: true, order: cancelled });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/mine -> order history of the logged-in customer
router.get('/mine', async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

export default router;
