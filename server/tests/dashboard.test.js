import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { clearDb, createIncidentFor, createService, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
let engineer;

async function getDashboard(query = '') {
  const res = await request(app).get(`/api/dashboard${query}`).set('Authorization', `Bearer ${engineer.token}`);
  expect(res.status).toBe(200);
  return res.body;
}

const ago = (time) => new Date(Date.now() - time);

/** Saves an incident that was fixed `daysAgo` days ago after `hoursTaken` hours. */
const createResolved = (daysAgo, hoursTaken, overrides) =>
  createIncidentFor(engineer.user, {
    status: 'resolved',
    createdAt: ago(daysAgo * DAY + hoursTaken * HOUR),
    resolvedAt: ago(daysAgo * DAY),
    ...overrides,
  });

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

  it('returns zeros, nulls and empty lists when there are no incidents', async () => {
    expect(await getDashboard()).toEqual({
      unresolved: { total: 0, bySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 }, services: 0, assigned: 0 },
      fixes: { averageMinutes: null, previousAverageMinutes: null, trend: [], resolvedTimes: [] },
      topServices: [],
      latest: [],
      reviews: [],
    });
  });

  it('summarises only open and investigating incidents', async () => {
    const service = (await createService()).id;
    await createIncidentFor(engineer.user, { severity: 'SEV1', service, assignee: engineer.user.id });
    await createIncidentFor(engineer.user, { severity: 'SEV1', service, status: 'investigating' });
    await createIncidentFor(engineer.user, { severity: 'SEV3' });
    await createIncidentFor(engineer.user, { severity: 'SEV1', status: 'resolved' });
    await createIncidentFor(engineer.user, { severity: 'SEV4', status: 'closed' });

    expect((await getDashboard()).unresolved).toEqual({
      total: 3,
      bySeverity: { SEV1: 2, SEV2: 0, SEV3: 1, SEV4: 0 },
      services: 2,
      assigned: 1,
    });
  });

  it('averages the last 30 days of fixes and compares them with the 30 days before', async () => {
    await createResolved(20, 2);
    await createResolved(1, 0.5);
    await createResolved(1, 1.5, { status: 'closed' });
    await createResolved(40, 5);
    await createResolved(70, 100);

    const { fixes } = await getDashboard();

    expect(fixes).toMatchObject({ averageMinutes: 80, previousAverageMinutes: 300, trend: [120, 60] });
  });

  it('lists when incidents were fixed in the last 7 days', async () => {
    await createResolved(2, 1);
    await createResolved(8, 1);

    expect((await getDashboard()).fixes.resolvedTimes).toHaveLength(1);
  });

  it('lists the four services with the most incidents', async () => {
    for (let count = 1; count <= 5; count += 1) {
      const service = await createService({ name: `Had ${count}` });
      for (let i = 0; i < count; i += 1) {
        await createIncidentFor(engineer.user, { service: service.id });
      }
    }

    const { topServices } = await getDashboard();

    expect(topServices.map(({ name, count }) => [name, count])).toEqual([
      ['Had 5', 5],
      ['Had 4', 4],
      ['Had 3', 3],
      ['Had 2', 2],
    ]);
    expect(topServices[0].serviceId).toMatch(/^[0-9a-f]{24}$/);
  });

  it('limits the latest incidents and top services to the chosen period', async () => {
    await createIncidentFor(engineer.user, { title: 'Reported today' });
    await createIncidentFor(engineer.user, { title: 'Reported on Monday', createdAt: ago(3 * DAY) });
    await createIncidentFor(engineer.user, { title: 'Reported last month', createdAt: ago(20 * DAY) });

    const titles = async (query) => (await getDashboard(query)).latest.map(({ title }) => title);

    expect(await titles('?days=1')).toEqual(['Reported today']);
    expect(await titles('')).toEqual(['Reported today', 'Reported on Monday']);
    expect(await titles('?days=30')).toHaveLength(3);
    expect((await getDashboard('?days=1')).topServices).toHaveLength(1);
  });

  it('rejects any other period', async () => {
    const res = await request(app).get('/api/dashboard?days=5').set('Authorization', `Bearer ${engineer.token}`);
    expect(res.status).toBe(400);
  });

  it('lists the two resolved incidents that have waited longest for review', async () => {
    await createResolved(1, 1, { title: 'Fixed yesterday' });
    await createResolved(3, 1, { title: 'Fixed first', assignee: engineer.user.id });
    await createResolved(2, 1, { title: 'Fixed second' });
    await createResolved(5, 1, { title: 'Already closed', status: 'closed' });

    const { reviews } = await getDashboard();

    expect(reviews.map(({ title }) => title)).toEqual(['Fixed first', 'Fixed second']);
    expect(reviews[0].assignee.name).toBe(engineer.user.name);
  });
});
