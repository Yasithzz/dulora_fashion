import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';
import { CATEGORIES } from './models/Product.js';
import admin from './routes/admin.js';
import auth from './routes/auth.js';
import cart from './routes/cart.js';
import images from './routes/images.js';
import orders from './routes/orders.js';
import products from './routes/products.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientUrls }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/config', (req, res) => res.json({ deliveryFee: env.deliveryFee, categories: CATEGORIES }));

app.use('/api', async (req, res, next) => {
  await connectDB();
  next();
});
app.use('/api/auth', auth);
app.use('/api/products', products);
app.use('/api/images', images);
app.use('/api/cart', cart);
app.use('/api/orders', orders);
app.use('/api/admin', admin);

app.use(notFound);
app.use(errorHandler);

export default app;
