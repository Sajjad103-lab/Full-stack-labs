const cart = require('./cart.service');
const { requireUser } = require('../auth/auth.service');
const { parseAddItem, parseUpdateQty } = require('./cart.validator');

const userId = (ctx) => requireUser(ctx.user).id; // 401 if not logged in

module.exports = {
  get: async (ctx) => [200, await cart.getCart(userId(ctx))],
  add: async (ctx) => [201, await cart.addItem(userId(ctx), parseAddItem(ctx.body))],
  update: async (ctx) =>
    [200, await cart.updateItem(userId(ctx), Number(ctx.params.productId), parseUpdateQty(ctx.body))],
  remove: async (ctx) => [200, await cart.removeItem(userId(ctx), Number(ctx.params.productId))],
  clear: async (ctx) => [200, await cart.clear(userId(ctx))],
};
