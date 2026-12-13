const request = require('supertest');
const app = require('../src/app');

describe('Auth API (/api/auth)', () => {
  test('registers a new engineer and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Maya Lin',
      email: 'maya@incidentdesk.dev',
      password: 'Password@123',
      role: 'engineer',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: 'Maya Lin',
      email: 'maya@incidentdesk.dev',
      role: 'engineer',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('prevents duplicate email registration with 409', async () => {
    const payload = {
      name: 'Maya Lin',
      email: 'dup@incidentdesk.dev',
      password: 'Password@123',
    };

    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('logs in an existing user and accesses /me', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@test.dev',
      password: 'Password@123',
      role: 'admin',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.dev',
      password: 'Password@123',
    });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.role).toBe('admin');
  });

  test('rejects invalid password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Engineer User',
      email: 'eng@test.dev',
      password: 'Password@123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'eng@test.dev',
      password: 'WrongPassword',
    });

    expect(res.statusCode).toBe(401);
  });
});
