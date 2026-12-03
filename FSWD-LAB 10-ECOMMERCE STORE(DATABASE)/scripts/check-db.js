async function main() {
  let closeDatabase;
  try {
    const database = require('../src/db/database');
    closeDatabase = database.closeDatabase;
    await database.initializeDatabase();
    const [result] = await database.dataSource.query(
      'SELECT current_database() AS database_name',
    );
    console.log(`PostgreSQL connection successful (${result.database_name}).`);
  } catch (error) {
    console.error('PostgreSQL connection check failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (closeDatabase) {
      try {
        await closeDatabase();
      } catch (error) {
        console.error('Failed to close the PostgreSQL connection:', error.message);
        process.exitCode = 1;
      }
    }
  }
}

main();
