import 'dotenv/config';
import { createApp } from './app.js';
import { pool } from './config/db.js';
import { initializeDatabase } from './db/init.js';

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await initializeDatabase({ seed: process.env.AUTO_SEED !== 'false' });
    const app = createApp();
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Rent Management API listening on port ${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Closing server and database pool...`);
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Failed to start backend server:', err);
    process.exit(1);
  }
}

start();
