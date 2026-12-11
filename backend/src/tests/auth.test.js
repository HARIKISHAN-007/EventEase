import express from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/User.js';
import { protect, authorizeRoles } from '../middlewares/authMiddleware.js';
import { errorHandler } from '../middlewares/errorMiddleware.js';
import {
  connectTestDatabase,
  clearTestDatabase,
  closeTestDatabase,
} from './testDb.js';

const TEST_JWT_SECRET = 'eventease-isolated-test-jwt-secret';

const buildRoleProtectedTestApp = () => {
  const testApp = express();
  testApp.use(express.json());
  testApp.get('/api/test/user-only', protect, (req, res) => {
    res.status(200).json({ success: true, role: req.user.role });
  });
  testApp.get('/api/test/admin-only', protect, authorizeRoles('admin'), (req, res) => {
    res.status(200).json({ success: true, role: req.user.role });
  });
  testApp.use(errorHandler);
  return testApp;
};

describe('Authentication System API & Middleware', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  const originalJwtExpiresIn = process.env.JWT_EXPIRES_IN;

  beforeAll(async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
    await connectTestDatabase();
    await User.init();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
    if (originalJwtExpiresIn === undefined) {
      delete process.env.JWT_EXPIRES_IN;
    } else {
      process.env.JWT_EXPIRES_IN = originalJwtExpiresIn;
    }
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes password, assigns user role, and excludes password from response', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'Asha@Example.com',
        password: 'Password123',
      });

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user).toMatchObject({
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
      });
      expect(response.body.user.password).toBeUndefined();

      const storedUser = await User.findOne({ email: 'asha@example.com' }).select('+password');
      expect(storedUser).toBeTruthy();
      expect(storedUser.password).not.toBe('Password123');
      expect(storedUser.password.startsWith('$2')).toBe(true);
      await expect(bcrypt.compare('Password123', storedUser.password)).resolves.toBe(true);
    });

    it('cannot assign admin role via public registration', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Attempt Admin',
        email: 'adminattempt@example.com',
        password: 'Password123',
        role: 'admin',
      });

      expect(response.statusCode).toBe(201);
      expect(response.body.user.role).toBe('user');

      const storedUser = await User.findOne({ email: 'adminattempt@example.com' });
      expect(storedUser.role).toBe('user');
    });

    it('rejects registration with missing fields', async () => {
      const response = await request(app).post('/api/auth/register').send({
        email: 'missing@example.com',
      });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects registration with invalid email format', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Invalid Email',
        email: 'not-an-email',
        password: 'Password123',
      });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects registration with weak password', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Weak Pass',
        email: 'weak@example.com',
        password: '123',
      });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects duplicate email registration', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'Password123',
      });

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'Password123',
      });

      expect(duplicate.statusCode).toBe(409);
      expect(duplicate.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'Password123',
      });
    });

    it('logs in successfully and returns JWT with id and role payload', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'Password123',
      });

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.password).toBeUndefined();
      expect(response.body.user.email).toBe('login@example.com');

      const decoded = jwt.verify(response.body.token, TEST_JWT_SECRET);
      expect(decoded.id).toBe(String(response.body.user.id));
      expect(decoded.role).toBe('user');
    });

    it('rejects incorrect password with generic error message', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword!',
      });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Invalid email or password.');
    });

    it('rejects non-existent user with generic error message', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123',
      });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Invalid email or password.');
    });
  });

  describe('GET /api/auth/me & JWT Protection', () => {
    it('returns authenticated user profile for valid JWT without password', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Me User',
        email: 'me@example.com',
        password: 'Password123',
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user).toMatchObject({
        name: 'Me User',
        email: 'me@example.com',
        role: 'user',
      });
      expect(response.body.user.password).toBeUndefined();
    });

    it('rejects missing authorization header with 401', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects invalid JWT with 401', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects expired JWT with 401', async () => {
      const user = await User.create({
        name: 'Expired User',
        email: 'expired@example.com',
        password: 'Password123',
      });

      const expiredToken = jwt.sign(
        { id: user._id.toString(), role: user.role },
        TEST_JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toContain('Session expired');
    });
  });

  describe('Protected Route & Role Authorization Middleware', () => {
    it('enforces authentication and admin role separation', async () => {
      const testApp = buildRoleProtectedTestApp();

      const standardUser = await User.create({
        name: 'Normal User',
        email: 'normal@example.com',
        password: 'Password123',
        role: 'user',
      });
      const adminUser = await User.create({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'Password123',
        role: 'admin',
      });

      const userToken = jwt.sign(
        { id: standardUser._id.toString(), role: standardUser.role },
        TEST_JWT_SECRET,
        { expiresIn: '1h' }
      );
      const adminToken = jwt.sign(
        { id: adminUser._id.toString(), role: adminUser.role },
        TEST_JWT_SECRET,
        { expiresIn: '1h' }
      );

      const unauthRes = await request(testApp).get('/api/test/user-only');
      expect(unauthRes.statusCode).toBe(401);

      const userAccessRes = await request(testApp)
        .get('/api/test/user-only')
        .set('Authorization', `Bearer ${userToken}`);
      expect(userAccessRes.statusCode).toBe(200);

      const userToAdminRes = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${userToken}`);
      expect(userToAdminRes.statusCode).toBe(403);

      const adminToAdminRes = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminToAdminRes.statusCode).toBe(200);
      expect(adminToAdminRes.body.role).toBe('admin');
    });
  });
});
