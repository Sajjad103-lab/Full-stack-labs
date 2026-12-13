const HttpError = require('../../core/http-error');

const MAX_QTY = 20;

function parseProductId(value) {
  const productId = Number(value);
  if (!Number.isInteger(productId) || productId < 1)
    throw new HttpError(400, 'productId must be a positive whole number');
  return productId;
}

function parseAddItem(b) {
  const qty = Number(b.qty ?? 1);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY)
    throw new HttpError(400, `qty must be a whole number from 1 to ${MAX_QTY}`);
  return { productId: parseProductId(b.productId), qty };
}

function parseUpdateQty(b) {
  const qty = Number(b.qty);
  if (!Number.isInteger(qty) || qty < 0 || qty > MAX_QTY)
    throw new HttpError(400, `qty must be a whole number from 0 to ${MAX_QTY}`);
  return qty;
}
module.exports = { parseAddItem, parseUpdateQty };
