// Run: node server.js (in another terminal), then: node api-test.js
const assert = require('node:assert/strict');
require('dotenv').config();
const BASE = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3000}/api`;
let token = '';
async function call(method, path, expectedStatus, body) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  console.log(`${method} ${path} -> ${r.status}`, JSON.stringify(data).slice(0, 160));
  assert.equal(r.status, expectedStatus, `${method} ${path} returned an unexpected status`);
  return data;
}
(async () => {
  const email = `sara${Date.now()}@example.com`;
  const products = await call('GET', '/products?category=Tea', 200);
  assert.ok(products.length > 0);
  const s = await call('POST', '/auth/signup', 201, { name: 'Sara Khan', email, password: 'secret1', confirm: 'secret1' });
  token = s.token;
  assert.ok(s.token);
  await call('POST', '/auth/login', 401, { email, password: 'wrong' });
  const login = await call('POST', '/auth/login', 200, { email, password: 'secret1' });
  token = login.token;
  await call('POST', '/cart/items', 201, { productId: 1, qty: 2 });
  await call('POST', '/cart/items', 201, { productId: 5, qty: 1 });
  const updatedCart = await call('PUT', '/cart/items/1', 200, { qty: 3 });
  assert.equal(updatedCart.items.find((item) => item.productId === 1).qty, 3);
  await call('GET', '/cart', 200);
  await call('DELETE', '/cart/items/5', 200);
  await call('POST', '/reviews', 201, { rating: 5, text: 'Lovely jasmine tea, arrived fast.' });
  const reviews = await call('GET', '/reviews', 200);
  assert.ok(reviews.count > 0);
  const order = await call('POST', '/checkout', 201, {
    name: 'Sara Khan', email, address: '12 Mall Rd', city: 'Rawalpindi', postal: '46000', payment: 'cod',
  });
  assert.equal(order.items.length, 1);
  const orders = await call('GET', '/orders', 200);
  assert.ok(orders.some((item) => item.id === order.id));
  const emptyCart = await call('GET', '/cart', 200);
  assert.equal(emptyCart.items.length, 0);
})().catch((error) => {
  console.error('API test failed:', error);
  process.exitCode = 1;
});
