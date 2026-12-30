import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { HttpError } from '../middleware/error.js';
import { CATEGORIES, Product } from '../models/Product.js';

const router = Router();
const PAGE_SIZE = 24;

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  'price-low': { price: 1, _id: 1 },
  'price-high': { price: -1, _id: 1 },
};

const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(CATEGORIES).optional(),
  sort: z.enum(Object.keys(SORTS)).default('newest'),
  featured: z.literal('1').optional(),
  ids: z.string().max(4000).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

router.get('/', async (req, res) => {
  const { q, category, sort, featured, ids, page } = listQuery.parse(req.query);
  const filter = { active: true };

  // Used by the cart to load current prices and stock.
  if (ids !== undefined) {
    const list = ids.split(',').filter((id) => mongoose.isValidObjectId(id)).slice(0, 100);
    const items = await Product.find({ ...filter, _id: { $in: list } });
    return res.json({ items, total: items.length, page: 1, pages: 1 });
  }

  if (category) filter.category = category;
  if (featured) filter.featured = true;
  if (q) {
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: pattern }, { color: pattern }, { category: pattern }];
  }
  const [items, total] = await Promise.all([
    Product.find(filter).sort(SORTS[sort]).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
});

// Categories that have something to show, each with a picture for the home page.
router.get('/categories', async (req, res) => {
  const rows = await Product.aggregate([
    { $match: { active: true } },
    { $sort: { featured: -1, createdAt: -1, _id: -1 } },
    { $group: { _id: '$category', image: { $first: { $first: '$images' } }, count: { $sum: 1 } } },
  ]);
  const items = rows.map((r) => ({ name: r._id, image: r.image || '', count: r.count }));
  items.sort((a, b) => CATEGORIES.indexOf(a.name) - CATEGORIES.indexOf(b.name));
  res.json({ items });
});

router.get('/:id', async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, active: true });
  if (!product) throw new HttpError(404, 'This product is no longer available.');
  res.json({ product });
});

export default router;
