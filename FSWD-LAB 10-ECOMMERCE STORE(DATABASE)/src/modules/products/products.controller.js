const products = require('./products.service');

module.exports = {
  list: async ({ url }) => [200, await products.list({
    category: url.searchParams.get('category'),
    q: url.searchParams.get('q') || '',
  })],
  get: async ({ params }) => [200, await products.getById(params.id)],
};
