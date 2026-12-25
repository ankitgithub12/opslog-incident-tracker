import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { clearDb, createIncidentFor, createService, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
let engineer;

const get = (path) => request(app).get(path).set('Authorization', `Bearer ${engineer.token}`);
const create = (body) =>
  request(app).post('/api/incidents').set('Authorization', `Bearer ${engineer.token}`).send(body);

beforeAll(startDb);
beforeEach(async () => {
  engineer = await createUser();
});
afterEach(clearDb);
afterAll(stopDb);

describe('POST /api/incidents', () => {
  const details = {
    title: 'Checkout is failing',
    description: 'Customers see an error when they pay.',
    severity: 'SEV1',
  };

  it('requires login', async () => {
    expect((await request(app).post('/api/incidents').send(details)).status).toBe(401);
  });

  it('creates an open incident and starts its timeline', async () => {
    const service = await createService({ name: 'Payments API' });
    const res = await create({ ...details, service: service.id });

    expect(res.status).toBe(201);
    expect(res.body.incident).toMatchObject({
      ...details,
      status: 'open',
      service: { id: service.id, name: 'Payments API' },
      reportedBy: { id: engineer.user.id, name: engineer.user.name },
      assignee: null,
      rootCause: null,
      resolvedAt: null,
    });
    expect(res.body.incident.timeline).toHaveLength(1);
    expect(res.body.incident.timeline[0]).toMatchObject({
      type: 'created',
      actor: { id: engineer.user.id, name: engineer.user.name },
    });
    expect(res.text).not.toContain(engineer.user.email);
  });

  it('ignores fields the client may not set', async () => {
    const service = await createService();
    const res = await create({ ...details, service: service.id, status: 'closed', rootCause: 'Made up cause' });

    expect(res.body.incident).toMatchObject({ status: 'open', rootCause: null });
  });

  it('names each missing field', async () => {
    const res = await create({});

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['description', 'service', 'severity', 'title']);
  });

  it('rejects an unknown or inactive service', async () => {
    const inactive = await createService({ isActive: false });

    for (const service of ['64b000000000000000000000', inactive.id]) {
      const res = await create({ ...details, service });
      expect(res.status).toBe(400);
      expect(res.body.error.fields).toHaveProperty('service');
    }
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns the incident with its timeline', async () => {
    const incident = await createIncidentFor(engineer.user);
    const res = await get(`/api/incidents/${incident.id}`);

    expect(res.status).toBe(200);
    expect(res.body.incident.id).toBe(incident.id);
    expect(res.body.incident.timeline).toHaveLength(1);
  });

  it('returns 400 for a malformed ID and 404 for an unknown one', async () => {
    expect((await get('/api/incidents/not-an-id')).status).toBe(400);
    expect((await get('/api/incidents/64b000000000000000000000')).status).toBe(404);
  });
});

describe('GET /api/incidents', () => {
  const titles = (res) => res.body.items.map((item) => item.title);

  it('returns an empty first page when there are no incidents', async () => {
    const res = await get('/api/incidents');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [], page: 1, limit: 10, total: 0, totalPages: 0 });
  });

  it('combines the status and severity filters', async () => {
    await createIncidentFor(engineer.user, { title: 'Match', status: 'open', severity: 'SEV1' });
    await createIncidentFor(engineer.user, { title: 'Wrong status', status: 'closed', severity: 'SEV1' });
    await createIncidentFor(engineer.user, { title: 'Wrong severity', status: 'open', severity: 'SEV4' });

    expect(titles(await get('/api/incidents?status=open&severity=SEV1'))).toEqual(['Match']);
  });

  it('treats "unresolved" as open or investigating', async () => {
    for (const status of ['open', 'investigating', 'resolved', 'closed']) {
      await createIncidentFor(engineer.user, { title: `This is ${status}`, status });
    }

    expect(titles(await get('/api/incidents?status=unresolved')).sort()).toEqual([
      'This is investigating',
      'This is open',
    ]);
  });

  it('filters by service and by assignee', async () => {
    const service = await createService();
    await createIncidentFor(engineer.user, { title: 'On service', service: service.id });
    await createIncidentFor(engineer.user, { title: 'Assigned', assignee: engineer.user.id });

    expect(titles(await get(`/api/incidents?service=${service.id}`))).toEqual(['On service']);
    expect(titles(await get(`/api/incidents?assignee=${engineer.user.id}`))).toEqual(['Assigned']);
  });

  it('pages through results, newest first, without timelines', async () => {
    for (let i = 1; i <= 12; i += 1) {
      await createIncidentFor(engineer.user, { title: `Incident ${i}`, createdAt: new Date(2026, 0, i) });
    }

    const res = await get('/api/incidents?page=2&limit=5');

    expect(res.body).toMatchObject({ page: 2, limit: 5, total: 12, totalPages: 3 });
    expect(titles(res)).toEqual(['Incident 7', 'Incident 6', 'Incident 5', 'Incident 4', 'Incident 3']);
    expect(res.body.items[0]).not.toHaveProperty('timeline');
  });

  it('searches titles for the literal text, ignoring letter case', async () => {
    await createIncidentFor(engineer.user, { title: 'Timeout (gateway)' });
    await createIncidentFor(engineer.user, { title: 'Wildcard .* in logs' });

    expect(titles(await get('/api/incidents?q=(GATE'))).toEqual(['Timeout (gateway)']);
    expect(titles(await get('/api/incidents?q=.*'))).toEqual(['Wildcard .* in logs']);
  });

  it.each(['limit=1000', 'page=0', 'status=broken', 'service=not-an-id', 'q=a%00b'])('rejects %s', async (query) => {
    expect((await get(`/api/incidents?${query}`)).status).toBe(400);
  });
});
