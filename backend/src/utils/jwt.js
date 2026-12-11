import jwt from 'jsonwebtoken';
import AppError from './AppError.js';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new AppError('Authentication service is not configured', 500);
  }
  return secret;
};

/**
 * Signs a JWT containing the user's ID and role.
 */
export const generateToken = (user) => {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '7d';

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn }
  );
};

/**
 * Verifies a JWT using JWT_SECRET and returns its decoded payload.
 */
export const verifyToken = (token) => {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
};
