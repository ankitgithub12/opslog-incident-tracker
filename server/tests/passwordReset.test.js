import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { resetLoginLimiter } from '../src/middleware/loginLimiter.js';
import { MAX_RESET_REQUESTS, clearResetLimiter } from '../src/middleware/resetLimiter.js';
import { User } from '../src/models/User.js';
import { clearDb, startDb, stopDb } from './helpers.js';

const app = createApp();
const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };
const NEW_PASSWORD = 'battery-staple-9';
let brevo;
let log;

const post = (path, body) => request(app).post(`/api/auth/${path}`).send(body);
const forgot = (email = asha.email) => post('forgot-password', { email });
const emails = () => brevo.mock.calls.map(([, { body }]) => JSON.parse(body));

/** Asks for a link and returns the token inside the email. */
async function getToken() {
  const before = brevo.mock.calls.length;
  await forgot();
  await vi.waitFor(() => expect(brevo.mock.calls.length).toBe(before + 1));
  return new URL(emails().at(-1).params.resetLink).searchParams.get('token');
}

beforeAll(startDb);
beforeEach(async () => {
  env.BREVO_API_KEY = 'test-key';
  env.BREVO_RESET_TEMPLATE_ID = 2;
  brevo = vi.fn(async () => new Response('{}', { status: 201 }));
  vi.stubGlobal('fetch', brevo);
  log = vi.spyOn(console, 'error').mockImplementation(() => {});
  await post('register', asha);
});
afterEach(async () => {
  delete env.BREVO_API_KEY;
  delete env.BREVO_RESET_TEMPLATE_ID;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await Promise.all([resetLoginLimiter(), clearResetLimiter()]);
  await clearDb();
});
afterAll(stopDb);

describe('POST /api/auth/forgot-password', () => {
  it('emails a link using the template', async () => {
    const token = await getToken();

    expect(emails()[0]).toEqual({
      to: [{ email: asha.email }],
      templateId: 2,
      params: { name: 'Asha', resetLink: `${env.CLIENT_ORIGIN}/reset-password?token=${token}` },
    });
    const saved = await User.findOne({ email: asha.email }).select('+resetTokenHash');
    expect(saved.resetTokenHash).not.toBe(token);
  });

  it('gives the same reply for an unknown email, and sends nothing', async () => {
    const [known, unknown] = [await forgot(), await forgot('nobody@example.com')];

    expect([known.status, unknown.status]).toEqual([202, 202]);
    expect(unknown.body).toEqual(known.body);
    await vi.waitFor(() => expect(brevo).toHaveBeenCalledTimes(1));
    expect(emails()[0].to).toEqual([{ email: asha.email }]);
  });

  it('sends one email when asked several times in a minute', async () => {
    await getToken();
    await Promise.all([forgot(), forgot(), forgot()]);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(brevo).toHaveBeenCalledTimes(1);
  });

  it('limits requests from one address', async () => {
    for (let i = 0; i < MAX_RESET_REQUESTS; i++) expect((await forgot(`user${i}@example.com`)).status).toBe(202);

    expect((await forgot()).status).toBe(429);
  });

  it('keeps links and HTML out of the name', async () => {
    await User.updateOne({ email: asha.email }, { name: '<a href="https://evil.example">Win</a>' });
    await getToken();

    expect(emails()[0].params.name).not.toMatch(/[<>:/."]/);
  });

  it('logs a failed email without showing it to the visitor', async () => {
    brevo.mockResolvedValue(new Response('{"code":"unauthorized","message":"Key not found"}', { status: 401 }));

    expect((await forgot()).status).toBe(202);
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(expect.stringContaining('Key not found')));
  });

  it('says when email is not set up', async () => {
    delete env.BREVO_API_KEY;
    const res = await forgot();

    expect(res.status).toBe(503);
    expect(res.body.error.message).toBe("Password reset isn't available yet.");
  });
});

describe('POST /api/auth/reset-password', () => {
  const reset = (token, password = NEW_PASSWORD) => post('reset-password', { token, password });

  it('changes the password', async () => {
    expect((await reset(await getToken())).status).toBe(200);

    expect((await post('login', asha)).status).toBe(401);
    expect((await post('login', { ...asha, password: NEW_PASSWORD })).status).toBe(200);
  });

  it('works only once, even when sent twice at the same time', async () => {
    const token = await getToken();
    const replies = await Promise.all([reset(token), reset(token)]);

    expect(replies.map(({ status }) => status).sort()).toEqual([200, 400]);
    expect((await reset(token)).body.error.code).toBe('INVALID_LINK');
  });

  it('rejects an expired or made-up link', async () => {
    const token = await getToken();
    await User.updateOne({ email: asha.email }, { resetExpiresAt: Date.now() - 1 });

    expect((await reset(token)).status).toBe(400);
    expect((await reset('made-up')).status).toBe(400);
    expect((await post('login', asha)).status).toBe(200);
  });

  it('keeps the link usable after a weak password', async () => {
    const token = await getToken();
    const weak = await reset(token, 'short');

    expect(weak.body.error.fields).toHaveProperty('password');
    expect((await reset(token)).status).toBe(200);
  });

  it('logs out everyone who used the old password', async () => {
    const { token: session } = (await post('login', asha)).body;
    const me = (value) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${value}`);
    expect((await me(session)).status).toBe(200);

    const token = await getToken();
    // Login tokens record whole seconds, so wait for the next one.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await reset(token);

    expect((await me(session)).status).toBe(401);
    const fresh = (await post('login', { ...asha, password: NEW_PASSWORD })).body.token;
    const res = await me(fresh);
    expect(res.status).toBe(200);
    expect(res.text).not.toMatch(/reset|passwordChangedAt/);
  });
});
