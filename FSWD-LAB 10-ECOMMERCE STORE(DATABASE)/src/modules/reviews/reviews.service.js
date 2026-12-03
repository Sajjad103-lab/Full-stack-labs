const { dataSource } = require('../../db/database');
const { Review } = require('../../db/entities');
const { money } = require('../../utils/money');

async function list() {
  const reviews = await dataSource.getRepository(Review).find({
    order: { createdAt: 'DESC', id: 'DESC' },
  });
  const average = reviews.length ? money(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : null;
  return { average, count: reviews.length, reviews };
}

async function create(user, { rating, text }) {
  return dataSource.getRepository(Review).save({
    author: user ? user.name : 'Guest',
    rating, text,
  });
}

module.exports = { list, create };
