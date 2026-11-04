import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { authenticateToken } from '../middleware/auth.js';
import { badRequest } from '../middleware/validate.js';

const router = Router();
router.use(authenticateToken);

// POST /api/orders { items: [{ productId, quantity }] }
// The cart contents arrive from the client (localStorage). Prices and totals are
// re-read from the DB and computed on the server - the browser is never trusted.
// Stock is decremented atomically; insufficient stock -> 409 Conflict.
router.post('/', async (req, res, next) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || !items.length)
      return badRequest(res, 'items must be a non-empty array');

    const orderItems = [];
    let total = 0;

    for (const { productId, quantity } of items) {
      if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1)
        return badRequest(res, 'Each item needs a valid productId and a quantity >= 1');

      // Atomic stock decrement: only succeeds if enough stock remains.
      const product = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!product) {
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

    const order = await Order.create({ user: req.user._id, items: orderItems, total });
    res.status(201).json({ success: true, order });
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
