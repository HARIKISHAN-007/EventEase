import AppError from '../utils/AppError.js';

/**
 * Handles requests to undefined API routes by forwarding a 404 AppError.
 */
export const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};
