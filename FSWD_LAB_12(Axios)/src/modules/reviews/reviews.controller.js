const reviews = require('./reviews.service');
const { validateReview } = require('./reviews.validator');

module.exports = {
  list: async () => [200, await reviews.list()],
  create: async ({ user, body }) => [201, await reviews.create(user, validateReview(body))],
};
