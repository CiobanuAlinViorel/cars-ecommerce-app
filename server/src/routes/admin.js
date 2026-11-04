import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { badRequest, requireFields, validateProductBody } from '../middleware/validate.js';

// Everything under /api/admin requires a valid JWT *and* the admin role.
// The role is verified on the server (403 Forbidden), not only hidden in the UI.
const router = Router();
router.use(authenticateToken, requireAdmin);

// POST /api/admin/products -> create a product (201)
router.post('/products', async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['name', 'brand', 'price', 'description', 'image', 'category']);
    if (missing.length) return badRequest(res, `Missing fields: ${missing.join(', ')}`);
    const errors = validateProductBody(req.body);
    if (errors.length) return badRequest(res, errors.join('; '));

    const product = await Product.create({ ...req.body, stock: req.body.stock ?? 0 });
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/products/:id -> update (200)
router.put('/products/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return badRequest(res, 'Invalid product id');
    const errors = validateProductBody(req.body);
    if (errors.length) return badRequest(res, errors.join('; '));

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/products/:id -> 204
router.delete('/products/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return badRequest(res, 'Invalid product id');
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders -> all customer orders (admin dashboard)
router.get('/orders', async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/orders/:id { status } -> update order status
router.patch('/orders/:id', async (req, res, next) => {
  try {
    const allowed = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(req.body.status))
      return badRequest(res, `status must be one of: ${allowed.join(', ')}`);
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

export default router;
