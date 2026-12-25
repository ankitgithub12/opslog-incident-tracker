import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { clearDb, createIncidentFor, createService, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
const HOUR = 60 * 60 * 1000;
let engineer;

async function getDashboard() {
  const res = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${engineer.token}`);
  expect(res.status).toBe(200);
  return res.body;
}

const createResolved = (hoursTaken, overrides) => {
  const createdAt = new Date('2026-01-01T00:00:00Z');
  return createIncidentFor(engineer.user, {
    status: 'resolved',
    createdAt,
    resolvedAt: new Date(createdAt.getTime() + hoursTaken * HOUR),
    ...overrides,
  });
};

beforeAll(startDb);
beforeEach(async () => {
  engineer = await createUser();
});
afterEach(clearDb);
afterAll(stopDb);

describe('GET /api/dashboard', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
  });

  it('returns zeros and nulls when there are no incidents', async () => {
    expect(await getDashboard()).toEqual({
      openBySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 },
      avgResolutionMinutes: null,
      topServices: [],
    });
  });

  it('counts only open and investigating incidents by severity', async () => {
    await createIncidentFor(engineer.user, { severity: 'SEV1', status: 'open' });
    await createIncidentFor(engineer.user, { severity: 'SEV1', status: 'investigating' });
    await createIncidentFor(engineer.user, { severity: 'SEV3', status: 'open' });
    await createIncidentFor(engineer.user, { severity: 'SEV1', status: 'resolved' });
    await createIncidentFor(engineer.user, { severity: 'SEV4', status: 'closed' });

    expect((await getDashboard()).openBySeverity).toEqual({ SEV1: 2, SEV2: 0, SEV3: 1, SEV4: 0 });
  });

  it('averages the time from report to fix, including closed incidents', async () => {
    await createResolved(0.5);
    await createResolved(1.5, { status: 'closed' });
    await createIncidentFor(engineer.user, { status: 'open' });

    expect((await getDashboard()).avgResolutionMinutes).toBe(60);
  });

  it('lists the five services with the most incidents', async () => {
    for (let count = 1; count <= 6; count += 1) {
      const service = await createService({ name: `Had ${count}` });
      for (let i = 0; i < count; i += 1) {
        await createIncidentFor(engineer.user, { service: service.id });
      }
    }

    const { topServices } = await getDashboard();

    expect(topServices.map(({ name, count }) => [name, count])).toEqual([
      ['Had 6', 6],
      ['Had 5', 5],
      ['Had 4', 4],
      ['Had 3', 3],
      ['Had 2', 2],
    ]);
    expect(topServices[0].serviceId).toMatch(/^[0-9a-f]{24}$/);
  });
});
