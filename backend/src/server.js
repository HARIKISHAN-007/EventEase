import 'dotenv/config';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
const PORT = Number(process.env.PORT) || 5000;

/**
 * Initializes the database connection and starts the HTTP server.
 */
const startServer = async () => {
  try {
    await connectDatabase();
  } catch (error) {
    // Log database startup errors without leaking connection credentials
    console.error('Database initialization error:', error.message);
  }

  const server = app.listen(PORT, () => {
    console.log(`EventEase backend server running on port ${PORT}`);
  });

  server.on('error', (error) => {
    console.error('HTTP server error:', error.message);
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();

export default app;
