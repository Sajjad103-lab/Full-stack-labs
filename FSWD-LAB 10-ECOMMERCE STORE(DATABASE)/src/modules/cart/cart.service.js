const { dataSource } = require('../../db/database');
const { CartItem } = require('../../db/entities');
const HttpError = require('../../core/http-error');
const { money } = require('../../utils/money');
const { FREE_SHIPPING_OVER, SHIPPING_FEE } = require('../../config');
const productsService = require('../products/products.service');

function cartSummary(items) {
  const subtotal = money(items.reduce((sum, item) => sum + item.lineTotal, 0));
  const free = items.length === 0 || subtotal >= FREE_SHIPPING_OVER;
  const shipping = free ? 0 : SHIPPING_FEE;
  return {
    items,
    subtotal,
    shipping,
    total: money(subtotal + shipping),
    freeShippingNote: free
      ? 'You get free shipping.'
      : `Add $${money(FREE_SHIPPING_OVER - subtotal)} more for free shipping.`,
  };
}

function toCartItem(line) {
  const product = line.product;
  return {
    productId: line.productId,
    name: product.name,
    image: product.image,
    price: product.price,
    qty: line.qty,
    lineTotal: money(product.price * line.qty),
  };
}

async function getCart(userId) {
  const lines = await dataSource.getRepository(CartItem).find({
    where: { userId },
    relations: { product: true },
    order: { productId: 'ASC' },
  });
  return cartSummary(lines.map(toCartItem));
}

async function addItem(userId, { productId, qty }) {
  if (!await productsService.findById(productId)) throw new HttpError(404, 'Product not found');
  const result = await dataSource.query(
    `INSERT INTO cart_items (user_id, product_id, qty)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id)
     DO UPDATE SET qty = cart_items.qty + EXCLUDED.qty, updated_at = CURRENT_TIMESTAMP
     WHERE cart_items.qty + EXCLUDED.qty <= 20
     RETURNING qty`,
    [userId, productId, qty],
  );
  if (result.length === 0) throw new HttpError(400, 'Cart quantity cannot exceed 20');
  return getCart(userId);
}

async function updateItem(userId, productId, qty) {
  const repository = dataSource.getRepository(CartItem);
  const result = qty === 0
    ? await repository.delete({ userId, productId })
    : await repository.update({ userId, productId }, { qty, updatedAt: new Date() });
  if (!result.affected) throw new HttpError(404, 'Item not in cart');
  return getCart(userId);
}

async function removeItem(userId, productId) {
  const result = await dataSource.getRepository(CartItem).delete({ userId, productId });
  if (!result.affected) throw new HttpError(404, 'Item not in cart');
  return getCart(userId);
}

async function clear(userId) {
  await dataSource.getRepository(CartItem).delete({ userId });
  return getCart(userId);
}

module.exports = { cartSummary, getCart, addItem, updateItem, removeItem, clear };
