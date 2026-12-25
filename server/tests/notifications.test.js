import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { Notification } from '../src/models/Notification.js';
import { clearDb, createIncidentFor, createService, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
let reporter;
let assignee;
let other;

const as = (person, method, path, body) =>
  request(app)[method](`/api${path}`).set('Authorization', `Bearer ${person.token}`).send(body);
const inbox = async (person) => (await as(person, 'get', '/notifications')).body.items;
const unread = async (person) => (await as(person, 'get', '/notifications/unread-count')).body.unread;

beforeAll(startDb);
beforeEach(async () => {
  [reporter, assignee, other] = [await createUser(), await createUser(), await createUser()];
});
afterEach(async () => {
  vi.restoreAllMocks();
  await clearDb();
});
afterAll(stopDb);

describe('who is notified', () => {
  const report = async (severity) =>
    as(reporter, 'post', '/incidents', {
      title: 'Checkout is failing',
      description: 'Customers see an error when they pay.',
      severity,
      service: (await createService()).id,
    });

  it('tells everyone else about a new SEV1', async () => {
    const { body } = await report('SEV1');

    expect(await inbox(reporter)).toEqual([]);
    for (const person of [assignee, other]) {
      const items = await inbox(person);
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        type: 'reported',
        read: false,
        actor: { name: reporter.user.name },
        incident: { id: body.incident.id, title: 'Checkout is failing', severity: 'SEV1' },
      });
    }
  });

  it('tells nobody about a new incident below SEV1', async () => {
    expect((await report('SEV2')).status).toBe(201);
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('tells the new assignee and the one they replace', async () => {
    const incident = await createIncidentFor(reporter.user, { assignee: assignee.user.id });
    await as(reporter, 'patch', `/incidents/${incident.id}/assignee`, { assigneeId: other.user.id });

    expect((await inbox(other)).map(({ type }) => type)).toEqual(['assigned']);
    expect((await inbox(assignee)).map(({ type }) => type)).toEqual(['unassigned']);
    expect(await inbox(reporter)).toEqual([]);
  });

  it('tells the reporter and assignee about comments and status changes, but not whoever made them', async () => {
    const incident = await createIncidentFor(reporter.user, { assignee: assignee.user.id });
    await as(assignee, 'patch', `/incidents/${incident.id}/status`, { status: 'investigating' });
    await as(other, 'post', `/incidents/${incident.id}/comments`, { message: 'Looking into it' });

    expect(await inbox(reporter)).toMatchObject([{ type: 'comment' }, { type: 'status_changed', status: 'investigating' }]);
    expect((await inbox(assignee)).map(({ type }) => type)).toEqual(['comment']);
    expect(await inbox(other)).toEqual([]);
  });

  it('tells someone once when they are both reporter and assignee', async () => {
    const incident = await createIncidentFor(reporter.user, { assignee: reporter.user.id });
    await as(other, 'post', `/incidents/${incident.id}/comments`, { message: 'Looking into it' });

    expect(await inbox(reporter)).toHaveLength(1);
  });

  it('sends nothing when the change is rejected', async () => {
    const incident = await createIncidentFor(reporter.user, { assignee: assignee.user.id });
    const res = await as(other, 'patch', `/incidents/${incident.id}/status`, { status: 'closed' });

    expect(res.status).toBe(409);
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('still saves the change when notifying fails', async () => {
    vi.spyOn(Notification, 'insertMany').mockRejectedValue(new Error('Database is full'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const incident = await createIncidentFor(reporter.user);
    const res = await as(other, 'post', `/incidents/${incident.id}/comments`, { message: 'Looking into it' });

    expect(res.status).toBe(201);
    expect(res.body.incident.timeline).toHaveLength(2);
    expect(log).toHaveBeenCalled();
  });
});

describe('reading notifications', () => {
  const send = async (recipient, details) => {
    const incident = await createIncidentFor(other.user);
    return Notification.create({
      recipient: recipient.user.id,
      type: 'comment',
      actor: other.user.id,
      incident: incident.id,
      ...details,
    });
  };

  it('requires login', async () => {
    expect((await request(app).get('/api/notifications')).status).toBe(401);
    expect((await request(app).get('/api/notifications/unread-count')).status).toBe(401);
  });

  it('pages through them, newest first', async () => {
    const older = await send(reporter, { createdAt: new Date(Date.now() - 60_000) });
    const newer = await send(reporter);
    const res = await as(reporter, 'get', '/notifications?limit=1&page=2');

    expect(res.body).toMatchObject({ total: 2, totalPages: 2, items: [{ id: older.id }] });
    expect((await inbox(reporter))[0].id).toBe(newer.id);
    expect(res.text).not.toContain('@example.com');
  });

  it('marks one as read', async () => {
    const first = await send(reporter);
    await send(reporter);

    expect(await unread(reporter)).toBe(2);
    expect((await as(reporter, 'patch', `/notifications/${first.id}/read`)).status).toBe(200);
    expect(await unread(reporter)).toBe(1);
  });

  it("does not let anyone read or change someone else's", async () => {
    const { id } = await send(reporter);

    expect(await inbox(other)).toEqual([]);
    expect((await as(other, 'patch', `/notifications/${id}/read`)).status).toBe(404);
    await as(other, 'post', '/notifications/read-all', { until: new Date().toISOString() });
    expect(await unread(reporter)).toBe(1);
  });

  it('marks all as read, except any that arrived later', async () => {
    await send(reporter, { createdAt: new Date(Date.now() - 60_000) });
    await send(reporter, { createdAt: new Date(Date.now() - 30_000) });
    const { asOf } = (await as(reporter, 'get', '/notifications?limit=1&page=2')).body;
    await send(reporter, { createdAt: new Date(Date.now() + 1000) });
    const res = await as(reporter, 'post', '/notifications/read-all', { until: asOf });

    expect(res.status).toBe(200);
    expect(await unread(reporter)).toBe(1);
  });

  it('rejects a missing or invalid time', async () => {
    expect((await as(reporter, 'post', '/notifications/read-all', {})).status).toBe(400);
    expect((await as(reporter, 'post', '/notifications/read-all', { until: 'now' })).status).toBe(400);
  });
});
