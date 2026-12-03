const dataSource = require('./data-source');

async function initializeDatabase() {
  if (!dataSource.isInitialized) await dataSource.initialize();
}

async function closeDatabase() {
  if (dataSource.isInitialized) await dataSource.destroy();
}

module.exports = { dataSource, initializeDatabase, closeDatabase };
