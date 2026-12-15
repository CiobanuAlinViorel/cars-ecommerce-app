import { after, before, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

// Set before app.js loads dotenv, so a real .env can never be used here.
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.CLIENT_ORIGIN = 'https://shop.example/';
process.env.REACT_CLIENT_ORIGIN = 'https://react.example';
process.env.STRIPE_SECRET_KEY = 'rk_test_placeholder';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_placeholder';

const { default: app } = await import('../src/app.js');
const { getStripe } = await import('../src/config/stripe.js');
const { default: Order } = await import('../src/models/Order.js');
const { default: Product } = await import('../src/models/Product.js');
const { default: User } = await import('../src/models/User.js');

const stripe = getStripe();
let mongo, server, base, customer, admin, car;
let create, expire, retrieve;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  mock.restoreAll();
  let count = 0;
  const { sessions } = stripe.checkout;
  create = mock.method(sessions, 'create', async () => {
    count += 1;
    return { id: `cs_${count}`, url: `https://checkout.stripe.com/cs_${count}` };
  });
  expire = mock.method(sessions, 'expire', async (id) => ({ id, status: 'expired' }));
  retrieve = mock.method(sessions, 'retrieve', async (id) => ({ id, status: 'complete' }));
  mock.method(console, 'error', () => {});

  await Promise.all([Order.deleteMany({}), Product.deleteMany({}), User.deleteMany({})]);
  customer = await User.create({ name: 'Test', email: 'test@example.com', passwordHash: 'x' });
  admin = await User.create({ name: 'Admin', email: 'admin@example.com', passwordHash: 'x', role: 'admin' });
  car = await addCar();
});

const addCar = (fields) =>
  Product.create({ name: 'Golf', brand: 'VW', price: 2000000, description: 'd', image: 'https://x/y.jpg', stock: 1, category: 'Hatchback', ...fields });

async function call(path, { user = customer, method = 'POST', body, origin } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(origin && { Origin: origin }),
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET)}`,
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

const buy = (items = [{ productId: car._id, quantity: 1 }]) => call('/api/orders', { body: { items } });
const stockOf = async (product = car) => (await Product.findById(product._id)).stock;
const statusOf = async (id) => (await Order.findById(id)).status;

async function sendEvent(type, orderId, fields = {}, secret = process.env.STRIPE_WEBHOOK_SECRET) {
  const payload = JSON.stringify({
    id: 'evt_1',
    object: 'event',
    type,
    data: { object: { id: 'cs_1', payment_intent: 'pi_1', payment_status: 'paid', metadata: { orderId }, ...fields } },
  });
  const res = await fetch(`${base}/api/stripe/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Stripe-Signature': stripe.webhooks.generateTestHeaderString({ payload, secret }),
    },
    body: payload,
  });
  return res.status;
}

test('checkout reserves stock and returns a Stripe page priced from the database', async () => {
  const { status, data } = await buy([{ productId: car._id, quantity: 1, price: 1 }]);
  assert.equal(status, 201);
  assert.equal(data.checkoutUrl, 'https://checkout.stripe.com/cs_1');
  assert.equal(data.order.status, 'pending');
  assert.equal(await stockOf(), 0);

  const params = create.mock.calls[0].arguments[0];
  assert.equal(params.line_items[0].price_data.unit_amount, 2000000);
  assert.equal(params.metadata.orderId, data.order._id);
  assert.equal(params.success_url, `https://shop.example/orders?placed=${data.order._id}`);
});

test('Stripe returns customers to the frontend they came from', async () => {
  const body = { items: [{ productId: car._id, quantity: 1 }] };
  const returnUrl = async (origin) => {
    await call('/api/orders', { body, origin });
    return create.mock.calls.at(-1).arguments[0].cancel_url;
  };
  assert.match(await returnUrl('https://react.example'), /^https:\/\/react\.example\/cart/);
  assert.match(await returnUrl('https://evil.example'), /^https:\/\/shop\.example\/cart/);
});

test('a paid session marks the order as paid, also when delivered twice', async () => {
  const { data } = await buy();
  assert.equal(await sendEvent('checkout.session.completed', data.order._id), 200);
  assert.equal(await sendEvent('checkout.session.completed', data.order._id), 200);
  const order = await Order.findById(data.order._id);
  assert.equal(order.status, 'paid');
  assert.equal(order.stripePaymentIntentId, 'pi_1');
  assert.ok(order.paidAt);
});

test('forged webhook events are rejected', async () => {
  const { data } = await buy();
  assert.equal(await sendEvent('checkout.session.completed', data.order._id, {}, 'whsec_wrong'), 400);
  assert.equal(await statusOf(data.order._id), 'pending');
});

test('delayed payment methods are only paid once the money arrives', async () => {
  const { data } = await buy();
  await sendEvent('checkout.session.completed', data.order._id, { payment_status: 'unpaid' });
  assert.equal(await statusOf(data.order._id), 'pending');
  await sendEvent('checkout.session.async_payment_succeeded', data.order._id);
  assert.equal(await statusOf(data.order._id), 'paid');
});

test('an expired session restores the stock exactly once', async () => {
  const { data } = await buy();
  await sendEvent('checkout.session.expired', data.order._id);
  await sendEvent('checkout.session.expired', data.order._id);
  assert.equal(await statusOf(data.order._id), 'cancelled');
  assert.equal(await stockOf(), 1);
});

test('cancelling closes the Stripe session and restores the stock', async () => {
  const { data } = await buy();
  const path = `/api/orders/${data.order._id}/cancel`;
  assert.equal((await call(path, { user: admin })).status, 404); // not their order
  assert.equal((await call(path)).status, 200);
  assert.equal(expire.mock.calls[0].arguments[0], 'cs_1');
  assert.equal(await stockOf(), 1);
});

test('an order whose payment was submitted cannot be cancelled', async () => {
  const { data } = await buy();
  expire.mock.mockImplementation(async () => { throw new Error('session is complete'); });
  assert.equal((await call(`/api/orders/${data.order._id}/cancel`)).status, 409);
  const patch = { user: admin, method: 'PATCH', body: { status: 'cancelled' } };
  assert.equal((await call(`/api/admin/orders/${data.order._id}`, patch)).status, 409);
  assert.equal(retrieve.mock.callCount(), 2);
  assert.equal(await stockOf(), 0);
});

test('an admin cancelling an unpaid order restores the stock', async () => {
  const { data } = await buy();
  const patch = { user: admin, method: 'PATCH', body: { status: 'cancelled' } };
  assert.equal((await call(`/api/admin/orders/${data.order._id}`, patch)).status, 200);
  assert.equal(await stockOf(), 1);
});

test('checking out again releases the abandoned reservation', async () => {
  const first = await buy();
  const second = await buy();
  assert.equal(second.status, 201);
  assert.equal(await statusOf(first.data.order._id), 'cancelled');
  assert.equal(await stockOf(), 0);
});

test('failed checkouts leave the stock unchanged', async () => {
  const soldOut = await addCar({ stock: 0 });
  assert.equal((await buy([{ productId: car._id, quantity: 1 }, { productId: soldOut._id, quantity: 1 }])).status, 409);
  assert.equal(await stockOf(), 1);

  const expensive = await addCar({ price: 60000000, stock: 2 });
  assert.equal((await buy([{ productId: expensive._id, quantity: 2 }])).status, 400);
  assert.equal(await stockOf(expensive), 2);

  create.mock.mockImplementation(async () => { throw new stripe.errors.StripeAPIError({ message: 'down' }); });
  assert.equal((await buy()).status, 502);
  assert.equal(await stockOf(), 1);
  assert.equal(await Order.countDocuments({ status: 'pending' }), 0);
});

test('checkout is refused before reserving stock when Stripe is not configured', async (t) => {
  const key = process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  t.after(() => { process.env.STRIPE_SECRET_KEY = key; });
  assert.equal((await buy()).status, 503);
  assert.equal(await stockOf(), 1);
});

// Keep last: it uses up the webhook's limit for the rest of this run.
test('the Stripe webhook is rate limited', async () => {
  const send = () => fetch(`${base}/api/stripe/webhook`, { method: 'POST' }).then((res) => res.status);
  const statuses = [];
  for (let i = 0; i < 301; i += 1) statuses.push(await send());
  assert.equal(statuses[0], 400);
  assert.equal(statuses.at(-1), 429);
});
