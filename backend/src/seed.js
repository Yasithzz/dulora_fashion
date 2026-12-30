// Creates the first admin and, only if the shop is empty, sample products.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Product } from './models/Product.js';
import { User } from './models/User.js';

const s = (...stock) => ['S', 'M', 'L', 'XL'].map((size, i) => ({ size, stock: stock[i] }));
const free = (stock) => [{ size: 'Free size', stock }];
const p = (file, name, category, color, price, sizes, featured, description) => ({
  name, category, color, price, sizes, featured, description, images: [`/products/${file}.svg`],
});

const products = [
  p('black-tie-gown', 'Nocturne evening gown', 'Gowns', 'Black', 24500, s(4, 6, 5, 2), true, 'A floor-length satin gown with a fitted bodice and a full, sweeping skirt. Fully lined.'),
  p('champagne-gown', 'Aurelia champagne gown', 'Gowns', 'Champagne', 27900, s(3, 4, 3, 1), true, 'Champagne satin cut close to the waist, then falling into deep folds. Made for weddings and receptions.'),
  p('emerald-gown', 'Mirissa long-sleeve gown', 'Gowns', 'Emerald', 23800, s(5, 5, 4, 3), false, 'Long sleeves and a soft A-line skirt in deep emerald crepe.'),
  p('gold-saree', 'Kandyan gold border saree', 'Sarees', 'Ivory and gold', 18500, free(8), true, 'Ivory silk-blend saree with a wide woven gold border. Includes an unstitched blouse piece.'),
  p('maroon-saree', 'Ruwani maroon saree', 'Sarees', 'Maroon', 16900, free(6), true, 'A rich maroon saree with a gold edge along the fall. Includes an unstitched blouse piece.'),
  p('rose-midi', 'Lotus midi dress', 'Dresses', 'Dusty rose', 9800, s(6, 8, 7, 4), true, 'A flared midi with short sleeves in breathable cotton blend. Side pockets.'),
  p('black-dress', 'Little black dress', 'Dresses', 'Black', 8900, s(7, 9, 6, 3), false, 'Sleeveless, knee-length and simple enough to wear anywhere.'),
  p('ivory-dress', 'Pearl dot dress', 'Dresses', 'Ivory', 8400, s(5, 7, 0, 2), false, 'A light ivory dress with a small gold dot and short sleeves.'),
  p('gold-blouse', 'Sunlit satin blouse', 'Tops', 'Gold', 5600, s(8, 10, 8, 5), true, 'Long-sleeve satin blouse with a relaxed fit. Tuck it in or leave it loose.'),
  p('white-top', 'Galle linen top', 'Tops', 'White', 4200, s(10, 12, 9, 6), false, 'A short-sleeve linen-blend top for hot days.'),
  p('black-skirt', 'Midnight flared skirt', 'Skirts', 'Black', 6200, s(6, 8, 6, 3), false, 'A long flared skirt with a gold waistband.'),
  p('blush-skirt', 'Blush pleated skirt', 'Skirts', 'Blush', 5900, s(5, 6, 5, 2), true, 'Soft pleats in blush satin, cut to sit just below the knee.'),
];

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || (ADMIN_PASSWORD || '').length < 8) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in backend/.env first.');
}

await connectDB();
await Promise.all([User.init(), Product.init()]);

const email = ADMIN_EMAIL.trim().toLowerCase();
// Any admin counts: after the email is changed in the admin pages, the old one must not come back.
if (await User.exists({ role: 'admin' })) {
  console.log('An admin account already exists.');
} else {
  await User.create({ name: 'Dulora Admin', email, role: 'admin', passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) });
  console.log(`Admin account created: ${email}`);
}

if (await Product.exists({})) {
  console.log('Products already exist, sample products skipped.');
} else {
  await Product.insertMany(products);
  console.log(`${products.length} sample products added.`);
}
await mongoose.disconnect();
