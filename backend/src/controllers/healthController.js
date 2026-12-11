import { getDatabaseState } from '../config/db.js';

/**
 * GET /api/health
 * Returns API and database health status.
 */
export const getHealthStatus = (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'EventEase API',
    database: getDatabaseState(),
    timestamp: new Date().toISOString(),
  });
};
