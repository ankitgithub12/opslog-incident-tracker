import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { clearDb, createService, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
let admin;
let engineer;

const send = (method, path, { token }, body) =>
  request(app)[method](path).set('Authorization', `Bearer ${token}`).send(body);

beforeAll(startDb);
beforeEach(async () => {
  admin = await createUser('admin');
  engineer = await createUser('engineer');
});
afterEach(clearDb);
afterAll(stopDb);

describe('GET /api/services', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/services')).status).toBe(401);
  });

  it('lists services by name for engineers', async () => {
    await createService({ name: 'web app' });
    await createService({ name: 'Payments API' });

    const res = await send('get', '/api/services', engineer);

    expect(res.status).toBe(200);
    expect(res.body.services.map((service) => service.name)).toEqual(['Payments API', 'web app']);
  });
});

describe('POST /api/services', () => {
  it('lets an admin create an active service', async () => {
    const res = await send('post', '/api/services', admin, { name: 'Payments API' });

    expect(res.status).toBe(201);
    expect(res.body.service).toMatchObject({ name: 'Payments API', description: '', isActive: true });
  });

  it('refuses an engineer', async () => {
    const res = await send('post', '/api/services', engineer, { name: 'Payments API' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('refuses an admin who has since been made an engineer', async () => {
    admin.user.role = 'engineer';
    await admin.user.save();

    const res = await send('post', '/api/services', admin, { name: 'Payments API' });

    expect(res.status).toBe(403);
  });

  it('rejects a name already in use, whatever its letter case', async () => {
    await createService({ name: 'Payments API' });
    const res = await send('post', '/api/services', admin, { name: 'payments api' });

    expect(res.status).toBe(409);
    expect(res.body.error.fields).toHaveProperty('name');
  });

  it('rejects a missing name', async () => {
    const res = await send('post', '/api/services', admin, {});

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('name');
  });
});

describe('PATCH /api/services/:id', () => {
  it('deactivates a service without hiding it or changing its other fields', async () => {
    const service = await createService({ name: 'Payments API', description: 'Takes card payments' });

    const res = await send('patch', `/api/services/${service.id}`, admin, { isActive: false });
    const list = await send('get', '/api/services', admin);

    expect(res.status).toBe(200);
    expect(res.body.service).toMatchObject({
      name: 'Payments API',
      description: 'Takes card payments',
      isActive: false,
    });
    expect(list.body.services).toHaveLength(1);
  });

  it('refuses an engineer', async () => {
    const service = await createService();
    const res = await send('patch', `/api/services/${service.id}`, engineer, { isActive: false });

    expect(res.status).toBe(403);
  });

  it('rejects an update with nothing to change', async () => {
    const service = await createService();
    const res = await send('patch', `/api/services/${service.id}`, admin, {});

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Send at least one field to change',
    });
  });

  it('returns 400 for a malformed ID and 404 for an unknown one', async () => {
    const malformed = await send('patch', '/api/services/not-an-id', admin, { isActive: false });
    const unknown = await send('patch', '/api/services/64b000000000000000000000', admin, { isActive: false });

    expect(malformed.status).toBe(400);
    expect(unknown.status).toBe(404);
  });
});
