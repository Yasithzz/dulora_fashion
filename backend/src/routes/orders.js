import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { changeStatus, newOrderNo, returnStock, takeStock } from '../services.js';
import { cartLines } from './cart.js';

const router = Router();
router.use(requireAuth);

const orderBody = z.object({
  items: cartLines.min(1, 'Your cart is empty.'),
  // What the customer saw on screen. A different total means a price changed.
  expectedTotal: z.number().int(),
  shipping: z.object({
    name: z.string().trim().min(2, 'Enter the name of the person receiving the order.').max(80),
    phone: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, ''))
      .pipe(z.string().regex(/^(?:0|\+94)\d{9}$/, 'Enter a Sri Lankan phone number, like 077 123 4567.')),
    address: z.string().trim().min(5, 'Enter the delivery address.').max(200),
    city: z.string().trim().min(2, 'Enter the city or town.').max(60),
    district: z.string().trim().min(2, 'Choose a district.').max(40),
    note: z.string().trim().max(300).default(''),
  }),
});

router.post('/', async (req, res) => {
  const body = orderBody.parse(req.body);

  // Prices always come from the database, never from the browser.
  const products = await Product.find({ _id: { $in: body.items.map((i) => i.productId) }, active: true });
  const byId = new Map(products.map((p) => [p.id, p]));
  const items = body.items.map(({ productId, size, qty }) => {
    const product = byId.get(productId.toLowerCase());
    if (!product?.price) throw new HttpError(409, 'An item in your cart is no longer available. Please update your cart.');
    return { productId: product.id, name: product.name, image: product.images[0] || '', size, price: product.price, qty };
  });
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total = subtotal + env.deliveryFee;
  if (total !== body.expectedTotal) {
    throw new HttpError(409, 'A price has changed. Please check your cart and try again.');
  }

  await takeStock(items);
  let order;
  try {
    order = await Order.create({
      orderNo: newOrderNo(),
      user: req.user._id,
      items,
      shipping: body.shipping,
      subtotal,
      deliveryFee: env.deliveryFee,
      total,
    });
  } catch (error) {
    await returnStock(items);
    throw error;
  }
  await User.updateOne({ _id: req.user._id }, { cart: [] });
  res.status(201).json({ order });
});

router.get('/', async (req, res) => {
  res.json({ items: await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100) });
});

const findOwn = async (req) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new HttpError(404, 'Order not found.');
  return order;
};

router.get('/:id', async (req, res) => res.json({ order: await findOwn(req) }));

router.post('/:id/cancel', async (req, res) => {
  const order = await findOwn(req);
  if (order.status !== 'pending') {
    throw new HttpError(409, 'This order is already being prepared. Please contact us to cancel it.');
  }
  res.json({ order: await changeStatus(order, 'cancelled') });
});

export default router;
