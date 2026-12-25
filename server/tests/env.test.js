import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const required = {
  MONGODB_URI: 'mongodb://localhost/opslog',
  JWT_SECRET: 'a-secret-that-is-at-least-32-characters',
};

describe('loadEnv', () => {
  it('fills in defaults for optional settings', () => {
    expect(loadEnv(required)).toEqual({
      ...required,
      PORT: 5000,
      JWT_EXPIRES_IN: '8h',
      CLIENT_ORIGIN: 'http://localhost:5173',
    });
  });

  it('needs both Google settings or neither', () => {
    expect(() => loadEnv({ ...required, GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' })).not.toThrow();
    expect(() => loadEnv({ ...required, GOOGLE_CLIENT_ID: 'only-the-id' })).toThrow(/GOOGLE_CLIENT_SECRET/);
  });

  it('needs both Brevo settings or neither, and a template number', () => {
    const brevo = { BREVO_API_KEY: 'key', BREVO_RESET_TEMPLATE_ID: '2' };
    expect(loadEnv({ ...required, ...brevo }).BREVO_RESET_TEMPLATE_ID).toBe(2);
    expect(() => loadEnv({ ...required, BREVO_API_KEY: '', BREVO_RESET_TEMPLATE_ID: '' })).not.toThrow();
    expect(() => loadEnv({ ...required, BREVO_API_KEY: 'key' })).toThrow(/BREVO_RESET_TEMPLATE_ID/);
    expect(() => loadEnv({ ...required, ...brevo, BREVO_RESET_TEMPLATE_ID: '#2' })).toThrow(/template number/);
  });

  it('names every setting that is missing or too weak', () => {
    expect(() => loadEnv({ JWT_SECRET: 'short' })).toThrow(/MONGODB_URI[\s\S]*JWT_SECRET/);
  });
});
