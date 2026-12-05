import express from 'express';
import request from 'supertest';
import { createRateLimiter } from '../../../middlewares/security/rateLimit.js';

const appWith = (options) => {
  const app = express();
  app.use(createRateLimiter({ windowMs: 60_000, enabledInTests: true, ...options }));
  app.all('/{*splat}', (req, res) => res.json({ ok: true }));
  return app;
};

describe('createRateLimiter', () => {
  it('answers 429 with the API error shape once the limit is reached', async () => {
    const app = appWith({ limit: 2, message: 'Trop de tentatives' });

    expect((await request(app).post('/login')).status).toBe(200);
    expect((await request(app).post('/login')).status).toBe(200);
    const blocked = await request(app).post('/login');

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ success: false, error: 'Trop de tentatives' });
    expect(blocked.headers).toHaveProperty('retry-after');
  });

  it('does not count skipped requests', async () => {
    const app = appWith({ limit: 1, message: 'x', skip: (req) => req.method !== 'POST' });

    for (let i = 0; i < 5; i += 1) {
      expect((await request(app).get('/get-session')).status).toBe(200);
    }
    expect((await request(app).post('/login')).status).toBe(200);
    expect((await request(app).post('/login')).status).toBe(429);
  });

  it('is off under Jest by default', async () => {
    const app = express();
    app.use(createRateLimiter({ windowMs: 60_000, limit: 1, message: 'x' }));
    app.get('/', (req, res) => res.json({ ok: true }));

    expect((await request(app).get('/')).status).toBe(200);
    expect((await request(app).get('/')).status).toBe(200);
  });
});
