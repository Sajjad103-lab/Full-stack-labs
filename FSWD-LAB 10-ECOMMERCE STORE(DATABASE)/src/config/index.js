const path = require('node:path');
require('dotenv').config();

const ROOT = path.join(__dirname, '..', '..');

module.exports = {
  PORT: Number(process.env.PORT || 3000),
  PUBLIC_DIR: path.join(ROOT, 'public'),
  FREE_SHIPPING_OVER: 50, // free shipping above this subtotal
  SHIPPING_FEE: 5,
};
