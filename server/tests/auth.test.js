import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { clearDb, createUser, startDb, stopDb } from './helpers.js';

const app = createApp();
const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };

const register = (body) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);
const getMe = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

beforeAll(startDb);
afterEach(clearDb);
afterAll(stopDb);

describe('POST /api/auth/register', () => {
  it('creates an engineer and never returns the password hash', async () => {
    const res = await register(asha);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'engineer' });
    expect(res.text).not.toMatch(/password/i);

    const saved = await User.findOne({ email: asha.email }).select('+passwordHash');
    expect(saved.passwordHash).not.toContain(asha.password);
  });

  it('ignores a role sent by the client', async () => {
    await register({ ...asha, role: 'admin' });

    const saved = await User.findOne({ email: asha.email });
    expect(saved.role).toBe('engineer');
  });

  it('rejects an email already in use, whatever its letter case', async () => {
    await register(asha);
    const res = await register({ ...asha, email: 'ASHA@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE');
    expect(res.body.error.fields).toHaveProperty('email');
  });

  it.each([
    ['shorter than 8 characters', 'short'],
    ['longer than the 72 bytes bcrypt can use', 'é'.repeat(37)],
  ])('rejects a password %s', async (_, password) => {
    const res = await register({ ...asha, password });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('password');
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with a working token', async () => {
    await register(asha);
    const res = await login({ email: ' Asha@example.com ', password: asha.password });

    expect(res.status).toBe(200);
    const me = await getMe(res.body.token);
    expect(me.status).toBe(200);
    expect(me.body.user).toEqual(res.body.user);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register(asha);
    const wrongPassword = await login({ email: asha.email, password: 'wrong-password' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: asha.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('rejects a query object in place of an email', async () => {
    await register(asha);
    const res = await login({ email: { $ne: null }, password: asha.password });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('rejects a missing token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects an invalid token', async () => {
    expect((await getMe('not-a-token')).status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const { user } = await createUser();
    const expired = jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: -10 });

    expect((await getMe(expired)).status).toBe(401);
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const { user, token } = await createUser();
    await user.deleteOne();

    expect((await getMe(token)).status).toBe(401);
  });
});

describe('GET /api/users', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/users')).status).toBe(401);
  });

  it('lists only the fields needed to pick an assignee', async () => {
    const { user, token } = await createUser();
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.users).toEqual([{ id: user.id, name: user.name, role: 'engineer' }]);
  });
});
