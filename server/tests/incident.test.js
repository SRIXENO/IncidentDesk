const request = require('supertest');
const app = require('../src/app');
const { Incident } = require('../src/models/Incident');

async function createAuthUser({ name, email, role }) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password@123',
    role,
  });
  return { token: res.body.token, user: res.body.user };
}

describe('Incident API (/api/incidents)', () => {
  let adminAuth;
  let engineerAuth;

  beforeEach(async () => {
    adminAuth = await createAuthUser({
      name: 'Admin Lead',
      email: 'admin@ops.dev',
      role: 'admin',
    });
    engineerAuth = await createAuthUser({
      name: 'OnCall Engineer',
      email: 'eng@ops.dev',
      role: 'engineer',
    });
  });

  test('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/incidents');
    expect(res.statusCode).toBe(401);
  });

  test('creates an incident with initial timeline entry', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        title: 'Database connection pool exhausted',
        description: 'Checkout requests timing out on primary DB.',
        service: 'checkout-api',
        severity: 'critical',
        assignee: engineerAuth.user.id,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe('open');
    expect(res.body.data.service).toBe('checkout-api');
    expect(res.body.data.timeline).toHaveLength(1);
    expect(res.body.data.timeline[0].type).toBe('created');
  });

  test('blocks invalid status jump Open -> Resolved with 400', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        title: 'DNS latency spike',
        service: 'coredns',
        severity: 'high',
      });

    const id = createRes.body.data._id;

    const jumpRes = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        status: 'resolved',
        rootCause: 'Tried to skip investigating stage',
      });

    expect(jumpRes.statusCode).toBe(400);
    expect(jumpRes.body.message).toMatch(/Invalid status transition/i);
  });

  test('enforces valid workflow Open -> Investigating -> Resolved with rootCause and blocks post-resolve changes', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        title: 'Kafka consumer lag',
        service: 'event-bus',
        severity: 'high',
      });

    const id = createRes.body.data._id;

    // Step 1: open -> investigating
    const invRes = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        status: 'investigating',
        statusNote: 'Checking partition rebalance logs',
      });

    expect(invRes.statusCode).toBe(200);
    expect(invRes.body.data.status).toBe('investigating');

    // Step 2: investigating -> resolved without rootCause should fail
    const missingRootCauseRes = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({ status: 'resolved' });

    expect(missingRootCauseRes.statusCode).toBe(400);
    expect(missingRootCauseRes.body.message).toMatch(/root cause/i);

    // Step 3: investigating -> resolved with rootCause succeeds
    const resolvedRes = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        status: 'resolved',
        rootCause: 'Broken consumer deployment rolled back to v4.2.1',
      });

    expect(resolvedRes.statusCode).toBe(200);
    expect(resolvedRes.body.data.status).toBe('resolved');
    expect(resolvedRes.body.data.resolvedAt).toBeTruthy();
    expect(resolvedRes.body.data.timeline.length).toBeGreaterThanOrEqual(3);

    // Step 4: resolved -> open must be blocked
    const reopenRes = await request(app)
      .patch(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ status: 'open' });

    expect(reopenRes.statusCode).toBe(400);
  });

  test('adds timeline comments to an incident', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        title: 'S3 upload failures',
        service: 'media-service',
        severity: 'medium',
      });

    const id = createRes.body.data._id;

    const noteRes = await request(app)
      .post(`/api/incidents/${id}/timeline`)
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ message: 'Escalated IAM policy issue to Cloud Infra team.' });

    expect(noteRes.statusCode).toBe(201);
    expect(noteRes.body.data.timeline).toHaveLength(2);
    expect(noteRes.body.data.timeline[1].message).toContain('Escalated IAM policy');
  });

  test('enforces RBAC: engineer cannot delete (403), admin can delete (200)', async () => {
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${engineerAuth.token}`)
      .send({
        title: 'Test alert cleanup',
        service: 'alertmanager',
        severity: 'low',
      });

    const id = createRes.body.data._id;

    const forbiddenRes = await request(app)
      .delete(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${engineerAuth.token}`);
    expect(forbiddenRes.statusCode).toBe(403);

    const okRes = await request(app)
      .delete(`/api/incidents/${id}`)
      .set('Authorization', `Bearer ${adminAuth.token}`);
    expect(okRes.statusCode).toBe(200);
  });

  test('supports search, filtering, and pagination', async () => {
    const payloads = [
      { title: 'Nginx 502 error', service: 'edge-proxy', severity: 'critical' },
      { title: 'Nginx config drift', service: 'edge-proxy', severity: 'low' },
      { title: 'Billing worker crash', service: 'billing-svc', severity: 'high' },
    ];

    for (const p of payloads) {
      await request(app)
        .post('/api/incidents')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send(p);
    }

    const searchRes = await request(app)
      .get('/api/incidents?search=Nginx&severity=critical&page=1&limit=1')
      .set('Authorization', `Bearer ${engineerAuth.token}`);

    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].title).toBe('Nginx 502 error');
    expect(searchRes.body.pagination.total).toBe(1);
    expect(searchRes.body.data[0].timeline).toBeUndefined(); // Lean list projection check
  });

  test('returns accurate dashboard stats and average resolution time', async () => {
    const now = Date.now();
    await Incident.create([
      {
        title: 'Active Critical Outage',
        service: 'auth-api',
        severity: 'critical',
        status: 'open',
        createdBy: adminAuth.user.id,
      },
      {
        title: 'Active High Latency',
        service: 'auth-api',
        severity: 'high',
        status: 'investigating',
        createdBy: adminAuth.user.id,
      },
      {
        title: 'Resolved Issue 60m',
        service: 'search-api',
        severity: 'medium',
        status: 'resolved',
        rootCause: 'Index rebuilt',
        createdBy: adminAuth.user.id,
        createdAt: new Date(now - 60 * 60000),
        resolvedAt: new Date(now),
      },
      {
        title: 'Resolved Issue 120m',
        service: 'search-api',
        severity: 'low',
        status: 'resolved',
        rootCause: 'Autoscaler threshold fixed',
        createdBy: adminAuth.user.id,
        createdAt: new Date(now - 120 * 60000),
        resolvedAt: new Date(now),
      },
    ]);

    const statsRes = await request(app)
      .get('/api/incidents/stats')
      .set('Authorization', `Bearer ${engineerAuth.token}`);

    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.openBySeverity).toEqual({
      critical: 1,
      high: 1,
      medium: 0,
      low: 0,
    });
    expect(statsRes.body.data.activeIncidents).toBe(2);
    expect(statsRes.body.data.avgResolutionMinutes).toBeCloseTo(90, 0);
  });

  test('exposes /api/health with X-Request-Id correlation header and OpenAPI /api/docs.json', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.headers['x-request-id']).toBeTruthy();

    const docsRes = await request(app).get('/api/docs.json');
    expect(docsRes.statusCode).toBe(200);
    expect(docsRes.body.openapi).toBe('3.0.3');
    expect(docsRes.body.paths['/incidents/stats']).toBeDefined();
  });
});
