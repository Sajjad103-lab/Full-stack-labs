// Kettle & Kiln store - entry point.   Run: node server.js   (Node.js 20+)
const { PORT } = require('./src/config');
const { initializeDatabase, closeDatabase } = require('./src/db/database');
const { createApp } = require('./src/app');

async function start() {
  await initializeDatabase();
  const server = createApp();

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${PORT} is already in use - another copy of the server is probably still running.`);
      console.error('Windows:  netstat -ano | findstr :' + PORT + '   then   taskkill /PID <pid> /F');
      console.error('Or use another port:  $env:PORT=3001; node server.js   (PowerShell)\n');
      process.exit(1);
    }
    throw err;
  });

  server.listen(PORT, () => console.log(`Store running: open http://localhost:${PORT}`));

  let stopping = false;
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      if (stopping) return;
      stopping = true;
      server.close(async (error) => {
        try {
          await closeDatabase();
          if (error) throw error;
          console.log('Store server and database connection closed.');
        } catch (closeError) {
          console.error('Failed to close the store cleanly:', closeError);
          process.exitCode = 1;
        }
      });
    });
  }
}

start().catch((error) => {
  console.error('Failed to start the store:', error);
  process.exitCode = 1;
});
