import express, { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { Image, imageType } from '../models/Image.js';
import { NEXT_STATUS, Order } from '../models/Order.js';
import { CATEGORIES, Product } from '../models/Product.js';
import { changeStatus } from '../services.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const LOW_STOCK = 3;
const PAGE_SIZE = 30;

router.get('/summary', async (req, res) => {
  const [byStatus, products, lowStock] = await Promise.all([
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$total' } } }]),
    Product.countDocuments({ active: true }),
    Product.find({ active: true, 'sizes.stock': { $lte: LOW_STOCK } }).sort({ name: 1 }).limit(20),
  ]);
  const orders = Object.fromEntries(Object.keys(NEXT_STATUS).map((s) => [s, { count: 0, total: 0 }]));
  for (const row of byStatus) orders[row._id] = { count: row.count, total: row.total };
  res.json({ orders, products, lowStock, lowStockLimit: LOW_STOCK });
});

const productBody = z.object({
  name: z.string().trim().min(2, 'Enter a product name.').max(120),
  description: z.string().trim().max(3000).default(''),
  category: z.enum(CATEGORIES, 'Choose a category.'),
  color: z.string().trim().max(200).default(''),
  price: z.number('Enter a price.').int('Use whole rupees for the price.').min(1, 'Enter a price.').max(10_000_000).nullable(),
  images: z
    .array(z.string().trim().max(600).regex(/^(https:\/\/|\/(?!\/))/, 'Photo links must start with https://'))
    .max(8, 'Use up to 8 photos.')
    .default([]),
  sizes: z
    .array(
      z
        .object({
          color: z.string().trim().max(40).default(''),
          label: z.string().trim().max(20).default(''),
          stock: z.number('Enter the stock count.').int('Stock must be a whole number.').min(0, 'Stock cannot be below 0.').max(100_000),
        })
        .refine((v) => v.color || v.label, 'Enter a colour or a size.')
        .transform((v) => ({ ...v, size: [v.color, v.label].filter(Boolean).join(' / ') })),
    )
    .max(120, 'That is too many colours and sizes.')
    .refine((list) => new Set(list.map((v) => v.size)).size === list.length, 'Each colour and size can be listed only once.'),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
}).refine((p) => p.price === null || p.sizes.length > 0, {
  message: 'Add at least one size with its stock before you set a price.',
  path: ['sizes'],
});

router.get('/products', async (req, res) => {
  res.json({ items: await Product.find().sort({ createdAt: -1, _id: -1 }) });
});

router.get('/products/:id', async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ product });
});

router.post('/products', async (req, res) => {
  res.status(201).json({ product: await Product.create(productBody.parse(req.body)) });
});

router.put('/products/:id', async (req, res) => {
  const body = productBody.parse(req.body);
  const updatedAt = z.iso.datetime('Refresh the page and try again.').parse(req.body.updatedAt);
  // If an order changed the stock while the form was open, saving would put the old count back.
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, updatedAt: new Date(updatedAt) },
    body,
    { returnDocument: 'after', runValidators: true },
  );
  if (!product) {
    if (await Product.exists({ _id: req.params.id })) {
      throw new HttpError(409, 'This product changed while you were editing (a new order, for example). Reload the page and try again.');
    }
    throw new HttpError(404, 'Product not found.');
  }
  res.json({ product });
});

router.delete('/products/:id', async (req, res) => {
  const { deletedCount } = await Product.deleteOne({ _id: req.params.id });
  if (!deletedCount) throw new HttpError(404, 'Product not found.');
  res.status(204).end();
});

// The browser shrinks photos before sending them. Vercel accepts at most 4.5 MB per request.
router.post('/images', express.raw({ type: 'image/*', limit: '4mb' }), async (req, res) => {
  const contentType = Buffer.isBuffer(req.body) && imageType(req.body);
  if (!contentType) throw new HttpError(400, 'Use a JPG, PNG or WebP photo.');
  const image = await Image.create({ data: req.body, contentType });
  res.status(201).json({ url: `/api/images/${image.id}` });
});

const ordersQuery = z.object({
  status: z.enum(Object.keys(NEXT_STATUS)).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

router.get('/orders', async (req, res) => {
  const { status, page } = ordersQuery.parse(req.query);
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).populate('user', 'name email'),
    Order.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), nextStatus: NEXT_STATUS });
});

router.patch('/orders/:id', async (req, res) => {
  const { status } = z.object({ status: z.enum(Object.keys(NEXT_STATUS)) }).parse(req.body);
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found.');
  const updated = await changeStatus(order, status);
  res.json({ order: await updated.populate('user', 'name email') });
});

export default router;
