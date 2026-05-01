// src/server.js
// Entry point — binds the Express app to a port
// Graceful shutdown handles in-flight requests before exiting

require('dotenv').config();

const app = require('./app');
const config = require('./config/app');
const prisma = require('./config/database');
const logger = require('./utils/logger');

const server = app.listen(config.port, () => {
  logger.info(`🚀 TaskFlow API running on port ${config.port}`);
  logger.info(`📖 Docs available at http://localhost:${config.port}/api-docs`);
  logger.info(`🌍 Environment: ${config.nodeEnv}`);
});

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
// On SIGTERM/SIGINT: stop accepting connections, finish in-flight, then exit
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  server.close(async () => {
    logger.info('HTTP server closed.');

    try {
      await prisma.$disconnect();
      logger.info('Database disconnected.');
    } catch (err) {
      logger.error('Error disconnecting database:', err);
    }

    process.exit(0);
  });

  // Force exit if graceful shutdown takes too long
  setTimeout(() => {
    logger.error('Graceful shutdown timeout. Forcing exit.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled promise rejections (prevent silent crashes)
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', { promise, reason });
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});
