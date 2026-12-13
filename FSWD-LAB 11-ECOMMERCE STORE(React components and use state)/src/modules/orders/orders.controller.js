const orders = require('./orders.service');
const { requireUser } = require('../auth/auth.service');
const { validateCheckout } = require('./orders.validator');

module.exports = {
  checkout: async (ctx) => {
    const user = requireUser(ctx.user);
    validateCheckout(ctx.body);
    return [201, await orders.checkout(user, ctx.body)];
  },
  list: async (ctx) => [200, await orders.listForUser(requireUser(ctx.user).id)],
  get: async (ctx) => [200, await orders.getForUser(requireUser(ctx.user).id, ctx.params.id)],
};
