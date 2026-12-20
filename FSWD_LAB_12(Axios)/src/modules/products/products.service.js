const { dataSource } = require('../../db/database');
const { Product } = require('../../db/entities');
const HttpError = require('../../core/http-error');

const productResponse = (product) => ({
  id: product.id,
  name: product.name,
  category: product.category,
  price: product.price,
  image: product.image,
  description: product.description,
});

async function list({ category, q } = {}) {
  const query = dataSource.getRepository(Product).createQueryBuilder('product');
  if (category && category !== 'All')
    query.andWhere('LOWER(product.category) = LOWER(:category)', { category });
  if (q) query.andWhere('product.name ILIKE :query', { query: `%${q}%` });
  const products = await query.orderBy('product.id', 'ASC').getMany();
  return products.map(productResponse);
}

async function findById(id) {
  const product = await dataSource.getRepository(Product).findOneBy({ id: Number(id) });
  return product ? productResponse(product) : null;
}

async function getById(id) {
  const product = await findById(id);
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
}

module.exports = { list, findById, getById };
