import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { resetLoginLimiter } from '../src/middleware/loginLimiter.js';
import { User } from '../src/models/User.js';
import { clearDb, startDb, stopDb } from './helpers.js';

const app = createApp();
const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const claims = {
  sub: 'google-123',
  aud: CLIENT_ID,
  iss: 'https://accounts.google.com',
  email: 'Asha@example.com',
  email_verified: true,
  name: 'Asha Rao',
};

const signIn = (code = 'one-time-code') => request(app).post('/api/auth/google').send({ code });
const reply = (status, body) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
const googleReturns = (changes) => {
  const fetchMock = reply(200, { id_token: jwt.sign({ ...claims, ...changes }, 'not-checked') });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

beforeAll(startDb);
beforeEach(() => {
  env.GOOGLE_CLIENT_ID = CLIENT_ID;
  env.GOOGLE_CLIENT_SECRET = 'test-secret';
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  delete env.GOOGLE_CLIENT_ID;
  delete env.GOOGLE_CLIENT_SECRET;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await resetLoginLimiter();
  await clearDb();
});
afterAll(stopDb);

describe('GET /api/auth/google', () => {
  it('gives the page the client ID, but never the secret', async () => {
    const res = await request(app).get('/api/auth/google');

    expect(res.body).toEqual({ clientId: CLIENT_ID });
  });

  it('says when Google sign-in is not set up', async () => {
    delete env.GOOGLE_CLIENT_ID;

    expect((await request(app).get('/api/auth/google')).body).toEqual({ clientId: null });
    expect((await signIn()).status).toBe(503);
  });
});

describe('POST /api/auth/google', () => {
  it('creates an engineer the first time and logs in to the same account after that', async () => {
    const fetchMock = googleReturns();
    const first = await signIn();
    const second = await signIn();

    expect(first.status).toBe(200);
    expect(first.body.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'engineer' });
    expect(first.text).not.toContain('google-123');
    expect(second.body.user.id).toBe(first.body.user.id);
    expect(await User.countDocuments()).toBe(1);
    expect(fetchMock.mock.calls[0][1].body.get('code')).toBe('one-time-code');

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${second.body.token}`);
    expect(me.status).toBe(200);
  });

  it('creates one account when the first sign-in is sent twice at once', async () => {
    googleReturns();
    const replies = await Promise.all([signIn(), signIn()]);

    expect(replies.map(({ status }) => status)).toEqual([200, 200]);
    expect(await User.countDocuments()).toBe(1);
  });

  it('does not take over an account that uses a password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'correct-horse' });
    googleReturns();
    const res = await signIn();

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('This email already has an account. Log in with your password.');
  });

  it('never lets a password open an account made with Google', async () => {
    googleReturns();
    await signIn();

    for (const password of ['placeholder', 'undefined', 'correct-horse']) {
      const res = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password });
      expect(res.status).toBe(401);
    }
  });

  it.each([
    ['is for another app', { aud: 'someone-else' }],
    ['is not from Google', { iss: 'https://example.com' }],
    ['has an unverified email', { email_verified: false }],
  ])('rejects a sign-in that %s', async (reason, changes) => {
    googleReturns(changes);

    expect((await signIn()).status).toBe(401);
    expect(await User.countDocuments()).toBe(0);
  });

  it('explains a bad code and an unreachable Google differently', async () => {
    vi.stubGlobal('fetch', reply(400, { error: 'invalid_grant' }));
    expect((await signIn()).status).toBe(401);

    vi.stubGlobal('fetch', reply(401, { error: 'invalid_client' }));
    expect((await signIn()).status).toBe(502);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('No connection')));
    expect((await signIn()).status).toBe(502);
  });

  it('requires a code', async () => {
    expect((await request(app).post('/api/auth/google').send({})).status).toBe(400);
  });

  it('uses the start of the email when Google sends no name', async () => {
    googleReturns({ name: undefined });

    expect((await signIn()).body.user.name).toBe('Asha');
  });
});
