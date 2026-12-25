import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { STATUSES } from '../src/constants.js';
import { Incident } from '../src/models/Incident.js';
import { canTransition } from '../src/services/incidentWorkflow.js';
import { clearDb, createIncidentFor, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
const rootCause = 'An expired certificate blocked card payments.';
const UNKNOWN_ID = '64b000000000000000000000';
let engineer;

const send = (method, incidentId, action, body) =>
  request(app)
    [method](`/api/incidents/${incidentId}/${action}`)
    .set('Authorization', `Bearer ${engineer.token}`)
    .send(body);
const changeStatus = (incident, body) => send('patch', incident.id, 'status', body);
const assign = (incident, assigneeId) => send('patch', incident.id, 'assignee', { assigneeId });
const comment = (incident, message) => send('post', incident.id, 'comments', { message });

describe('canTransition', () => {
  it('allows only the next step in the workflow', () => {
    const allowed = STATUSES.flatMap((from) =>
      STATUSES.filter((to) => canTransition(from, to)).map((to) => `${from} > ${to}`),
    );

    expect(allowed).toEqual(['open > investigating', 'investigating > resolved', 'resolved > closed']);
  });
});

describe('incident workflow', () => {
  beforeAll(startDb);
  beforeEach(async () => {
    engineer = await createUser();
  });
  afterEach(clearDb);
  afterAll(stopDb);

  describe('changing status', () => {
    it('records who changed it, and from what', async () => {
      const incident = await createIncidentFor(engineer.user);
      const res = await changeStatus(incident, { status: 'investigating' });

      expect(res.status).toBe(200);
      expect(res.body.incident).toMatchObject({ status: 'investigating', resolvedAt: null });
      expect(res.body.incident.timeline).toHaveLength(2);
      expect(res.body.incident.timeline[1]).toMatchObject({
        type: 'status_changed',
        from: 'open',
        to: 'investigating',
        actor: { name: engineer.user.name },
      });
    });

    it('refuses to skip a step', async () => {
      const incident = await createIncidentFor(engineer.user);
      const res = await changeStatus(incident, { status: 'resolved', rootCause });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_TRANSITION');
    });

    it.each([[undefined], ['              ']])('refuses to resolve with root cause %j', async (cause) => {
      const incident = await createIncidentFor(engineer.user, { status: 'investigating' });
      const res = await changeStatus(incident, { status: 'resolved', rootCause: cause });

      expect(res.status).toBe(400);
      expect(res.body.error.fields).toHaveProperty('rootCause');
    });

    it('saves the root cause and the time when resolving', async () => {
      const incident = await createIncidentFor(engineer.user, { status: 'investigating' });
      const res = await changeStatus(incident, { status: 'resolved', rootCause });

      expect(res.status).toBe(200);
      expect(res.body.incident).toMatchObject({ status: 'resolved', rootCause });
      expect(Date.now() - new Date(res.body.incident.resolvedAt)).toBeLessThan(5000);
    });

    it('keeps the root cause when closing, even if another is sent', async () => {
      const incident = await createIncidentFor(engineer.user, { status: 'resolved', rootCause });
      const res = await changeStatus(incident, { status: 'closed', rootCause: 'A different explanation' });

      expect(res.body.incident).toMatchObject({ status: 'closed', rootCause });
    });

    it('lets only one of two simultaneous changes through', async () => {
      const incident = await createIncidentFor(engineer.user);
      const results = await Promise.all([
        changeStatus(incident, { status: 'investigating' }),
        changeStatus(incident, { status: 'investigating' }),
      ]);

      expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
      expect((await Incident.findById(incident.id)).timeline).toHaveLength(2);
    });

    it('returns 404 for an unknown incident', async () => {
      expect((await changeStatus({ id: UNKNOWN_ID }, { status: 'investigating' })).status).toBe(404);
    });
  });

  describe('assigning', () => {
    it('assigns, then unassigns, recording both names', async () => {
      const incident = await createIncidentFor(engineer.user);

      const assigned = await assign(incident, engineer.user.id);
      const unassigned = await assign(incident, null);

      expect(assigned.body.incident.assignee).toEqual({ id: engineer.user.id, name: engineer.user.name });
      expect(unassigned.body.incident.assignee).toBeNull();
      expect(unassigned.body.incident.timeline.slice(1)).toMatchObject([
        { type: 'assigned', to: engineer.user.name },
        { type: 'assigned', from: engineer.user.name },
      ]);
    });

    it('adds nothing to the timeline when the assignee is unchanged', async () => {
      const incident = await createIncidentFor(engineer.user, { assignee: engineer.user.id });
      const res = await assign(incident, engineer.user.id);

      expect(res.status).toBe(200);
      expect(res.body.incident.timeline).toHaveLength(1);
    });

    it('treats an ID in capital letters as the same person', async () => {
      const incident = await createIncidentFor(engineer.user, { assignee: engineer.user.id });
      const res = await assign(incident, engineer.user.id.toUpperCase());

      expect(res.body.incident.timeline).toHaveLength(1);
    });

    it('rejects an unknown user and a missing assignee', async () => {
      const incident = await createIncidentFor(engineer.user);

      for (const assigneeId of [UNKNOWN_ID, undefined]) {
        const res = await assign(incident, assigneeId);
        expect(res.status).toBe(400);
        expect(res.body.error.fields).toHaveProperty('assigneeId');
      }
    });
  });

  describe('commenting', () => {
    it('adds the comment to the timeline', async () => {
      const incident = await createIncidentFor(engineer.user);
      const res = await comment(incident, '  Rolled back the release.  ');

      expect(res.status).toBe(201);
      expect(res.body.incident.timeline[1]).toMatchObject({
        type: 'comment',
        message: 'Rolled back the release.',
      });
    });

    it('rejects an empty comment', async () => {
      const incident = await createIncidentFor(engineer.user);
      expect((await comment(incident, '   ')).status).toBe(400);
    });

    it('returns 404 for an unknown incident', async () => {
      expect((await comment({ id: UNKNOWN_ID }, 'Hello')).status).toBe(404);
    });
  });

  it('refuses to assign or comment on a closed incident', async () => {
    const incident = await createIncidentFor(engineer.user, { status: 'closed' });

    expect((await assign(incident, engineer.user.id)).status).toBe(409);
    expect((await comment(incident, 'One more thing')).status).toBe(409);
    expect((await Incident.findById(incident.id)).timeline).toHaveLength(1);
  });
});
