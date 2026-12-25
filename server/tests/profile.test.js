import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { MAX_WRONG_PASSWORDS, clearPasswordLimiter } from '../src/middleware/passwordLimiter.js';
import { User } from '../src/models/User.js';
import { createToken } from '../src/services/authService.js';
import { clearDb, createIncidentFor, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse', workspace: 'Platform' };
const NEW_PASSWORD = 'battery-staple-9';

const send = (method, path, token, body) =>
  request(app)[method](`/api${path}`).set('Authorization', `Bearer ${token}`).send(body);
const register = async () => (await request(app).post('/api/auth/register').send(asha)).body.token;
const login = (password) => request(app).post('/api/auth/login').send({ email: asha.email, password });

beforeAll(startDb);
afterEach(async () => {
  await clearPasswordLimiter();
  await clearDb();
});
afterAll(stopDb);

it('needs a login', async () => {
  expect((await request(app).get('/api/profile')).status).toBe(401);
  expect((await request(app).patch('/api/profile').send({})).status).toBe(401);
  expect((await request(app).post('/api/profile/password').send({})).status).toBe(401);
});

describe('GET /api/profile', () => {
  it("counts only the person's own incidents", async () => {
    const [me, other] = [await createUser(), await createUser()];
    await createIncidentFor(me.user);
    await createIncidentFor(other.user, { assignee: me.user.id, status: 'investigating' });
    await createIncidentFor(other.user, { assignee: me.user.id, status: 'resolved' });
    await createIncidentFor(other.user, { assignee: me.user.id, status: 'closed' });
    await createIncidentFor(other.user);
    const res = await send('get', '/profile', me.token);

    expect(res.body).toEqual({
      signIn: { password: true, google: false },
      incidents: { reported: 1, assigned: 1, fixed: 2 },
    });
  });

  it('knows when someone only uses Google', async () => {
    const user = await User.create({ name: 'Ravi', email: 'ravi@example.com', googleId: 'google-1' });
    const res = await send('get', '/profile', createToken(user.id));

    expect(res.body.signIn).toEqual({ password: false, google: true });
    expect(res.text).not.toContain('google-1');
  });
});

describe('PATCH /api/profile', () => {
  it('changes the name and team, but not the email or role', async () => {
    const token = await register();
    const changes = { name: ' Asha Rao ', workspace: 'Payments', email: 'new@example.com', role: 'admin' };
    const res = await send('patch', '/profile', token, changes);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      name: 'Asha Rao',
      workspace: 'Payments',
      email: asha.email,
      role: 'engineer',
    });
    expect(res.text).not.toContain('passwordHash');
    expect((await send('get', '/auth/me', token)).body.user.name).toBe('Asha Rao');
  });

  it('removes the team when it is left empty', async () => {
    const res = await send('patch', '/profile', await register(), { name: 'Asha', workspace: ' ' });

    expect(res.status).toBe(200);
    expect(res.body.user).not.toHaveProperty('workspace');
  });

  it('explains a name or team that is too short', async () => {
    const res = await send('patch', '/profile', await register(), { name: 'A', workspace: 'B' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['name', 'workspace']);
  });
});

describe('POST /api/profile/password', () => {
  const change = (token, currentPassword = asha.password, newPassword = NEW_PASSWORD) =>
    send('post', '/profile/password', token, { currentPassword, newPassword });

  it('changes the password, ends other sessions and keeps this one', async () => {
    const oldToken = await register();
    // Login tokens record whole seconds, so wait for the next one.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const res = await change(oldToken);

    expect(res.status).toBe(200);
    expect((await send('get', '/auth/me', oldToken)).status).toBe(401);
    expect((await send('get', '/auth/me', res.body.token)).status).toBe(200);
    expect((await login(asha.password)).status).toBe(401);
    expect((await login(NEW_PASSWORD)).status).toBe(200);
  });

  it('refuses a wrong current password without ending the session', async () => {
    const token = await register();
    const res = await change(token, 'wrong-password');

    expect(res.status).toBe(403);
    expect(res.body.error.fields.currentPassword).toBe('This is not your current password');
    expect((await send('get', '/auth/me', token)).status).toBe(200);
    expect((await login(asha.password)).status).toBe(200);
  });

  it('stops repeated guesses for that person only', async () => {
    const token = await register();
    for (let i = 0; i < MAX_WRONG_PASSWORDS; i++) expect((await change(token, 'wrong-password')).status).toBe(403);

    expect((await change(token)).status).toBe(429);
    const other = await createUser();
    expect((await change(other.token, 'wrong-password')).status).toBe(403);
  });

  it('saves only one of two changes sent at once', async () => {
    const token = await register();
    const replies = await Promise.all([change(token), change(token, asha.password, 'another-pass-7')]);

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 403]);
  });

  it('refuses a weak or unchanged password', async () => {
    const token = await register();

    expect((await change(token, asha.password, 'short')).body.error.fields).toHaveProperty('newPassword');
    expect((await change(token, asha.password, asha.password)).body.error.fields).toHaveProperty('newPassword');
  });

  it('cancels a reset link that was not used', async () => {
    const token = await register();
    await User.updateOne({ email: asha.email }, { resetTokenHash: 'hash', resetExpiresAt: Date.now() + 60_000 });
    await change(token);

    const saved = await User.findOne({ email: asha.email }).select('+resetTokenHash');
    expect(saved.resetTokenHash).toBeUndefined();
  });

  it('tells Google users to add a password by email', async () => {
    const user = await User.create({ name: 'Ravi', email: 'ravi@example.com', googleId: 'google-1' });
    const res = await change(createToken(user.id), 'placeholder');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_PASSWORD');
  });
});
