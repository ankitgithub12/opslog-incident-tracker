import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { validate } from '../src/middleware/validate.js';
import { AppError } from '../src/utils/AppError.js';
import { startDb, stopDb } from './helpers.js';

// Runs one handler behind the real error handler.
function appWith(...handlers) {
  const app = express();
  app.use(express.json());
  app.post('/test', ...handlers);
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  beforeAll(startDb);
  afterAll(stopDb);
  afterEach(() => vi.restoreAllMocks());

  it('uses the status, code and fields of an AppError', async () => {
    const app = appWith(() => {
      throw new AppError(403, 'FORBIDDEN', 'Admins only', { role: 'Must be admin' });
    });

    const res = await request(app).post('/test');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'Admins only', fields: { role: 'Must be admin' } },
    });
  });

  it('turns a MongoDB duplicate key error into a 409', async () => {
    const Item = mongoose.model('Item', new mongoose.Schema({ name: { type: String, unique: true } }));
    await Item.init();
    const app = appWith(async () => {
      await Item.create({ name: 'same' });
      await Item.create({ name: 'same' });
    });

    const res = await request(app).post('/test');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE');
    expect(res.body.error.fields).toEqual({ name: 'This name is already in use' });
  });

  it('logs unexpected errors but hides their details from the client', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = appWith(() => {
      throw new Error('secret database detail');
    });

    const res = await request(app).post('/test');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
    expect(log).toHaveBeenCalledOnce();
  });
});

describe('validate', () => {
  const app = appWith(
    validate({
      body: z.object({ title: z.string().trim().min(5) }),
      query: z.object({ page: z.coerce.number().default(1) }),
    }),
    (req, res) => res.json(req.valid),
  );

  it('passes parsed values on as req.valid', async () => {
    const res = await request(app).post('/test?page=2').send({ title: '  Outage  ', extra: 'dropped' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ body: { title: 'Outage' }, query: { page: 2 } });
  });

  it('names the field that failed', async () => {
    const res = await request(app).post('/test').send({ title: 'abc' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields).toHaveProperty('title');
  });

  it('treats a missing body as an empty one', async () => {
    const res = await request(app).post('/test');

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('title');
  });
});
