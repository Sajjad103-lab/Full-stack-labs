const assert = require('node:assert/strict');
require('node:process').loadEnvFile && require('node:fs').existsSync('.env') && process.loadEnvFile();
const origin = 'http://127.0.0.1:' + (process.env.WEB_PORT || 8080);
async function get(path) {
  const r = await fetch(origin + path, { signal: AbortSignal.timeout(10000) });
  assert.equal(r.status, 200, path);
  return r;
}
(async () => {
  assert.match(await (await get('/')).text(), /js\/app\.bundle\.js/);
  assert.ok((await (await get('/js/app.bundle.js')).text()).length > 1000);
  assert.equal((await (await get('/api/health')).json()).status, 'ok');
  const products = await (await get('/api/products')).json();
  assert.ok(Array.isArray(products) && products.length);
  console.log('Storefront, bundle, health and catalog passed:', products.length, 'products');
})().catch(e => { console.error(e); process.exitCode = 1; });
