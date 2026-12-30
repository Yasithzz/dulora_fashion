import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid product.');
export const MAX_QTY = 20;

export const cartLines = z
  .array(
    z.object({
      productId: objectId,
      size: z.string().trim().min(1).max(70),
      qty: z.number().int().min(1).max(MAX_QTY),
    }),
  )
  .max(50, 'The cart is full.');

router.get('/', (req, res) => res.json({ items: req.user.cart }));

router.put('/', async (req, res) => {
  req.user.cart = cartLines.parse(req.body?.items);
  await req.user.save();
  res.json({ items: req.user.cart });
});

// After login: add what the visitor picked as a guest to the saved cart.
router.post('/merge', async (req, res) => {
  const merged = new Map();
  for (const line of [...req.user.cart, ...cartLines.parse(req.body?.items)]) {
    const key = `${line.productId}|${line.size}`;
    const qty = (merged.get(key)?.qty || 0) + line.qty;
    merged.set(key, { productId: line.productId, size: line.size, qty: Math.min(qty, MAX_QTY) });
  }
  req.user.cart = [...merged.values()].slice(0, 50);
  await req.user.save();
  res.json({ items: req.user.cart });
});

export default router;
