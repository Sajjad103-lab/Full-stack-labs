const seed = require('../src/db/seed');

async function main() {
  let database;
  let exitCode = 0;

  try {
    database = require('../src/db/database');
    await database.initializeDatabase();
    const inserted = await database.dataSource.transaction(async (manager) => {
      let products = 0;
      let reviews = 0;

      for (const product of seed.products) {
        const rows = await manager.query(
          `INSERT INTO products (id, name, category, price, image, description)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO NOTHING
           RETURNING id`,
          [product.id, product.name, product.category, product.price, product.image, product.description],
        );
        products += rows.length;
      }

      for (const review of seed.reviews) {
        const rows = await manager.query(
          `INSERT INTO reviews (id, author, rating, text, created_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING
           RETURNING id`,
          [review.id, review.author, review.rating, review.text, review.createdAt],
        );
        reviews += rows.length;
      }

      for (const table of ['products', 'reviews']) {
        await manager.query(
          `SELECT setval(
            pg_get_serial_sequence('${table}', 'id'),
            COALESCE(MAX(id), 1),
            COUNT(*) > 0
          ) FROM ${table}`,
        );
      }

      return { products, reviews };
    });

    console.log(
      `Seed complete: ${inserted.products} products and ${inserted.reviews} reviews inserted.`,
    );
  } catch (error) {
    console.error('Database seeding failed:', error.message);
    exitCode = 1;
  } finally {
    if (database) {
      try {
        await database.closeDatabase();
      } catch (error) {
        console.error('Failed to close the PostgreSQL connection:', error.message);
        exitCode = 1;
      }
    }
  }

  if (exitCode) process.exitCode = exitCode;
}

main();
