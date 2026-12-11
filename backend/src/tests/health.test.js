import request from 'supertest';
import app from '../app.js';

describe('API Health & Error Handling Endpoints', () => {
  it('GET /api/health returns 200 and server status JSON', async () => {
    const response = await request(app).get('/api/health');

    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'EventEase API',
    });
    expect(response.body.database).toBeDefined();
    expect(response.body.timestamp).toBeDefined();
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const response = await request(app).get('/api/non-existent-route');

    expect(response.statusCode).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
    });
    expect(response.body.message).toContain('Route not found');
  });

  it('enforces CORS_ORIGIN allowlist when configured', async () => {
    const originalCorsOrigin = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = 'https://eventease.vercel.app';

    try {
      const allowedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://eventease.vercel.app');
      expect(allowedRes.statusCode).toBe(200);
      expect(allowedRes.headers['access-control-allow-origin']).toBe(
        'https://eventease.vercel.app'
      );

      const blockedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://unauthorized.example.com');
      expect(blockedRes.statusCode).toBe(403);
      expect(blockedRes.body.message).toContain('CORS');
    } finally {
      if (originalCorsOrigin === undefined) {
        delete process.env.CORS_ORIGIN;
      } else {
        process.env.CORS_ORIGIN = originalCorsOrigin;
      }
    }
  });
});
