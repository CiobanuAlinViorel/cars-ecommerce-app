import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';

const router = Router();

// _id breaks ties, so a car never appears on two pages.
const SORTS = {
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  mileage_asc: { mileage: 1, _id: 1 },
};

// GET /api/products?search=&category=&minPrice=&maxPrice=&page=&limit=&inStock=&sort=
// Server-side pagination + filtering. Prices in the query are EURO (converted to
// cents internally).
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      category,
      minPrice,
      maxPrice,
      inStock,
      sort,
      page = '1',
      limit = '12',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));

    const filter = {};
    if (search) filter.$text = { $search: String(search) };
    if (category) filter.category = String(category);
    if (inStock === 'true') filter.stock = { $gt: 0 };
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && Number.isFinite(+minPrice))
        filter.price.$gte = Math.round(+minPrice * 100);
      if (maxPrice !== undefined && Number.isFinite(+maxPrice))
        filter.price.$lte = Math.round(+maxPrice * 100);
      if (!Object.keys(filter.price).length) delete filter.price;
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(
          Object.hasOwn(SORTS, sort)
            ? SORTS[sort]
            : search ? { score: { $meta: 'textScore' } } : { createdAt: -1 }
        )
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      items,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/categories -> distinct list for the filter dropdown
router.get('/categories', async (req, res, next) => {
  try {
    res.json({ success: true, categories: await Product.distinct('category') });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id))
      return res.status(400).json({ success: false, message: 'Invalid product id' });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

export default router;
