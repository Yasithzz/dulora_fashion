// Needs MongoDB running locally. Uses its own temporary database and removes it at the end.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';

process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/dulora_test_${process.pid}_${Date.now()}`;
process.env.JWT_SECRET = 'test-secret';
process.env.DELIVERY_FEE = '400';

const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');
const { User } = await import('../src/models/User.js');
const { Product } = await import('../src/models/Product.js');

let server, base, customer, other, admin, product;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};
const register = (email) =>
  call('POST', '/auth/register', { body: { name: 'Test User', email, password: 'password-1' } });
const shipping = { name: 'Test User', phone: '077 123 4567', address: '1 Test Road', city: 'Galle', district: 'Galle' };
const buy = (token, qty, extra = {}) =>
  call('POST', '/orders', {
    token,
    body: { items: [{ productId: product.id, size: 'M', qty }], shipping, expectedTotal: 1000 * qty + 400, ...extra },
  });
const stock = async () => (await Product.findById(product.id)).sizes[0].stock;

before(async () => {
  await connectDB();
  await User.init();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
  customer = (await register('Customer@Example.com')).body.token;
  other = (await register('other@example.com')).body.token;
  admin = (await register('admin@example.com')).body.token;
  await User.updateOne({ email: 'admin@example.com' }, { role: 'admin' });
  product = await Product.create({ name: 'Dress (new)', category: 'Dresses', price: 1000, sizes: [{ size: 'M', stock: 5 }] });
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('register and login', async () => {
  assert.equal((await register('customer@example.com')).status, 409);
  const ok = await call('POST', '/auth/login', { body: { email: 'customer@example.com', password: 'password-1' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.passwordHash, undefined);
  assert.equal((await call('POST', '/auth/login', { body: { email: 'customer@example.com', password: 'wrong' } })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { email: { $ne: '' }, password: 'x' } })).status, 400);
});

test('a new account cannot make itself admin', async () => {
  const res = await call('POST', '/auth/register', {
    body: { name: 'Sneaky', email: 'sneaky@example.com', password: 'password-1', role: 'admin' },
  });
  assert.equal(res.body.user.role, 'customer');
});

test('admin routes are closed to customers and visitors', async () => {
  assert.equal((await call('GET', '/admin/summary')).status, 401);
  assert.equal((await call('GET', '/admin/summary', { token: customer })).status, 403);
  assert.equal((await call('GET', '/admin/summary', { token: admin })).status, 200);
});

test('product search, filter and hidden products', async () => {
  const hidden = await Product.create({ name: 'Hidden', category: 'Tops', price: 10, active: false, sizes: [] });
  assert.equal((await call('GET', '/products')).body.total, 1);
  assert.equal((await call('GET', '/products?q=(new)')).body.total, 1);
  assert.equal((await call('GET', '/products?category=Tops')).body.total, 0);
  assert.equal((await call('GET', `/products/${hidden.id}`)).status, 404);
  assert.equal((await call('GET', '/products/not-an-id')).status, 404);
});

test('guest cart merges into the saved cart', async () => {
  const items = [{ productId: product.id, size: 'M', qty: 2 }];
  await call('PUT', '/cart', { token: customer, body: { items } });
  const merged = await call('POST', '/cart/merge', { token: customer, body: { items } });
  assert.equal(merged.body.items.length, 1);
  assert.equal(merged.body.items[0].qty, 4);
});

test('order: totals, stock, privacy, cancel returns stock once', async () => {
  assert.equal((await buy(customer, 1, { expectedTotal: 1 })).status, 409);
  assert.equal((await buy(customer, 6)).status, 409);
  assert.equal(await stock(), 5);

  const res = await buy(customer, 2);
  assert.equal(res.status, 201);
  assert.equal(res.body.order.total, 2400);
  assert.equal(await stock(), 3);
  assert.equal((await call('GET', '/cart', { token: customer })).body.items.length, 0);

  const path = `/orders/${res.body.order._id}`;
  assert.equal((await call('GET', path, { token: other })).status, 404);
  assert.equal((await call('POST', `${path}/cancel`, { token: other })).status, 404);

  const cancels = await Promise.all([1, 2, 3].map(() => call('POST', `${path}/cancel`, { token: customer })));
  assert.equal(cancels.filter((r) => r.status === 200).length, 1);
  assert.equal(await stock(), 5);
});

test('two buyers cannot both get the last pieces', async () => {
  const results = await Promise.all([buy(customer, 3), buy(other, 3)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await stock(), 2);
});

test('admin moves an order forward only in the right steps', async () => {
  const { order } = (await buy(customer, 1)).body;
  const set = (status) => call('PATCH', `/admin/orders/${order._id}`, { token: admin, body: { status } });
  assert.equal((await set('delivered')).status, 409);
  assert.equal((await set('confirmed')).status, 200);
  assert.equal((await call('POST', `/orders/${order._id}/cancel`, { token: customer })).status, 409);
  assert.equal((await set('shipped')).status, 200);
  assert.equal((await set('delivered')).status, 200);
  assert.equal((await set('cancelled')).status, 409);
});

test('admin product create, stale edit, delete', async () => {
  const body = { name: 'Skirt', category: 'Skirts', price: 500, sizes: [{ label: 'S', stock: 1 }] };
  const bad = await call('POST', '/admin/products', { token: admin, body: { ...body, images: ['javascript:alert(1)'] } });
  assert.equal(bad.status, 400);
  const made = (await call('POST', '/admin/products', { token: admin, body })).body.product;
  const path = `/admin/products/${made._id}`;
  const edit = { ...body, price: 600, updatedAt: made.updatedAt };
  assert.equal((await call('PUT', path, { token: admin, body: edit })).body.product.price, 600);
  assert.equal((await call('PUT', path, { token: admin, body: edit })).status, 409);
  assert.equal((await call('DELETE', path, { token: admin })).status, 204);
});

test('photos are saved in the database and served back', async () => {
  const send = (token, body) =>
    fetch(`${base}/admin/images`, { method: 'POST', body, headers: { 'content-type': 'image/png', authorization: `Bearer ${token}` } });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  assert.equal((await send(customer, png)).status, 403);
  assert.equal((await send(admin, Buffer.from('<script>'))).status, 400);
  const res = await send(admin, png);
  assert.equal(res.status, 201);
  const photo = await fetch(base.replace('/api', '') + (await res.json()).url);
  assert.equal(photo.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await photo.arrayBuffer()), png);
});

test('colours and sizes, and products without a price', async () => {
  const body = { name: 'Colour top', category: 'Tops', price: 700, sizes: [{ color: 'Black', label: 'M', stock: 2 }, { color: 'White', label: 'M', stock: 1 }] };
  const made = (await call('POST', '/admin/products', { token: admin, body })).body.product;
  assert.deepEqual(made.sizes.map((s) => s.size), ['Black / M', 'White / M']);
  const order = (id, expectedTotal) =>
    call('POST', '/orders', { token: customer, body: { items: [{ productId: id, size: 'White / M', qty: 1 }], shipping, expectedTotal } });
  assert.equal((await order(made._id, 1100)).status, 201);
  assert.equal((await order(made._id, 1100)).status, 409);

  assert.equal((await call('POST', '/admin/products', { token: admin, body: { ...body, sizes: [] } })).status, 400);
  const ask = await call('POST', '/admin/products', { token: admin, body: { ...body, price: null, sizes: [] } });
  assert.equal(ask.status, 201);
  assert.equal((await order(ask.body.product._id, 400)).status, 409);
  const { items } = (await call('GET', '/products/categories')).body;
  assert.deepEqual(items.map((c) => c.name), ['Dresses', 'Tops']);
});

test('changing the login email and password', async () => {
  const old = (await register('change@example.com')).body.token;
  const change = (body, token = old) => call('PUT', '/auth/account', { token, body });
  const next = { currentPassword: 'password-1', email: 'changed@example.com', newPassword: 'password-2' };
  assert.equal((await change({ ...next, currentPassword: 'wrong' })).status, 400);
  assert.equal((await change({ ...next, newPassword: 'short' })).status, 400);
  assert.equal((await change({ ...next, email: 'other@example.com' })).status, 409);
  const done = await change(next);
  assert.equal(done.status, 200);
  assert.equal((await call('GET', '/auth/me', { token: old })).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: done.body.token })).body.user.email, 'changed@example.com');
  const login = (email, password) => call('POST', '/auth/login', { body: { email, password } });
  assert.equal((await login('change@example.com', 'password-1')).status, 401);
  assert.equal((await login('changed@example.com', 'password-1')).status, 401);
  assert.equal((await login('changed@example.com', 'password-2')).status, 200);
});
