import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { MAX_DAYS, currentDay } from '../src/services/onCallService.js';
import { clearDb, createIncidentFor, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
let admin;
let first;
let second;

const as = (person, method, path, body) =>
  request(app)[method](`/api${path}`).set('Authorization', `Bearer ${person.token}`).send(body);
const schedule = async (days = 4) => (await as(first, 'get', `/on-call?days=${days}`)).body;
const whoIsOn = async (days) => (await schedule(days)).shifts.map(({ user }) => user.id);
const setRota = (...people) => as(admin, 'put', '/on-call/rota', { members: people.map(({ user }) => user.id) });
const setShift = (day, person) => as(admin, 'put', `/on-call/shifts/${day}`, { userId: person?.user.id ?? null });

beforeAll(startDb);
beforeEach(async () => {
  [admin, first, second] = [await createUser('admin'), await createUser(), await createUser()];
});
afterEach(async () => {
  vi.useRealTimers();
  await clearDb();
});
afterAll(stopDb);

describe('GET /api/on-call', () => {
  it('needs a login and a sensible number of days', async () => {
    expect((await request(app).get('/api/on-call')).status).toBe(401);
    expect((await as(first, 'get', '/on-call?days=0')).status).toBe(400);
    expect((await as(first, 'get', `/on-call?days=${MAX_DAYS + 1}`)).status).toBe(400);
  });

  it('gives everyone a turn until an admin chooses a rota', async () => {
    const { shifts, isDefault } = await schedule(3);

    expect(isDefault).toBe(true);
    expect(new Set(shifts.map(({ user }) => user.id)).size).toBe(3);
    expect(new Date(shifts[0].startsAt).getTime()).toBeLessThanOrEqual(Date.now());
    expect(new Date(shifts[0].endsAt).getTime()).toBeGreaterThan(Date.now());
    expect(shifts[1].startsAt).toBe(shifts[0].endsAt);
    expect(shifts[0].user).not.toHaveProperty('email');
  });

  it('changes over at 12:30 UTC', () => {
    const at = (time) => currentDay(new Date(time).getTime());

    expect(at('2026-01-10T12:30:00Z')).toBe(at('2026-01-10T12:29:00Z') + 1);
    expect(at('2026-01-11T12:29:00Z')).toBe(at('2026-01-10T12:30:00Z'));
  });
});

describe('choosing the rota', () => {
  it('follows the chosen order, starting with the current shift', async () => {
    expect((await setRota(second, first)).status).toBe(200);
    const [a, b] = [second.user.id, first.user.id];

    expect(await whoIsOn(4)).toEqual([a, b, a, b]);
    expect((await schedule()).isDefault).toBe(false);
  });

  it('leaves out people who join later', async () => {
    await setRota(first);
    await createUser();

    expect(new Set(await whoIsOn(7))).toEqual(new Set([first.user.id]));
  });

  it('is only for admins', async () => {
    const members = [first.user.id];

    expect((await as(first, 'put', '/on-call/rota', { members })).status).toBe(403);
    expect((await as(first, 'put', `/on-call/shifts/${currentDay()}`, { userId: null })).status).toBe(403);
  });

  it('refuses an empty rota, repeats and unknown people', async () => {
    expect((await setRota()).status).toBe(400);
    expect((await setRota(first, first)).status).toBe(400);
    expect((await setRota({ user: { id: '0'.repeat(24) } })).status).toBe(400);
    expect((await schedule()).isDefault).toBe(true);
  });

  it('keeps one rota when two admins save the first one together', async () => {
    const replies = await Promise.all([setRota(first), setRota(first)]);

    expect(replies.map(({ status }) => status)).toEqual([200, 200]);
    expect(new Set(await whoIsOn(3))).toEqual(new Set([first.user.id]));
  });
});

describe('covering a shift', () => {
  it('changes one shift only, and can be undone', async () => {
    await setRota(first);
    const tomorrow = currentDay() + 1;
    expect((await setShift(tomorrow, second)).status).toBe(200);
    const { shifts } = await schedule(3);

    expect(shifts.map(({ user }) => user.id)).toEqual([first.user.id, second.user.id, first.user.id]);
    expect(shifts.map(({ isCover }) => isCover)).toEqual([false, true, false]);

    await setShift(tomorrow, null);
    expect((await schedule(3)).shifts[1]).toMatchObject({ user: { id: first.user.id }, isCover: false });
  });

  it('refuses shifts that are over or far ahead, and unknown people', async () => {
    expect((await setShift(currentDay() - 1, first)).status).toBe(400);
    expect((await setShift(currentDay() + MAX_DAYS, first)).status).toBe(400);
    expect((await setShift(currentDay(), { user: { id: '0'.repeat(24) } })).status).toBe(400);
  });
});

describe('GET /api/updates', () => {
  const version = async () => (await as(first, 'get', '/updates')).body.version;

  it('needs a login', async () => {
    expect((await request(app).get('/api/updates')).status).toBe(401);
  });

  it('stays the same until something changes', async () => {
    const incident = await createIncidentFor(first.user);
    const before = await version();
    expect(await version()).toBe(before);

    const changes = [
      () => as(second, 'post', `/incidents/${incident.id}/comments`, { message: 'Looking into it' }),
      () => as(admin, 'post', '/services', { name: 'Payments API' }),
      () => as(second, 'patch', '/profile', { name: 'New Name', workspace: '' }),
      () => setRota(first),
      () => setShift(currentDay(), second),
      () => setShift(currentDay(), null),
    ];
    const seen = [before];
    for (const change of changes) {
      expect((await change()).status).toBeLessThan(300);
      seen.push(await version());
    }
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('changes when the on-call shift does', async () => {
    const before = await version();
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 24 * 60 * 60 * 1000 });
    const { createToken } = await import('../src/services/authService.js');
    const res = await as({ token: createToken(first.user.id) }, 'get', '/updates');

    expect(res.body.version).not.toBe(before);
  });
});

describe('POST /api/profile/tour', () => {
  it('remembers that the tour was seen, for that person only', async () => {
    const me = async (person) => (await as(person, 'get', '/auth/me')).body.user;
    expect(await me(first)).not.toHaveProperty('tourSeenAt');

    expect((await as(first, 'post', '/profile/tour')).status).toBe(200);
    expect(await me(first)).toHaveProperty('tourSeenAt');
    expect(await me(second)).not.toHaveProperty('tourSeenAt');
    expect((await request(app).post('/api/profile/tour')).status).toBe(401);
    expect(await User.countDocuments()).toBe(3);
  });
});
