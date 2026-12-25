import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi.js';
import { api, getToken, onSessionExpired, renewToken, setToken } from './client.js';

describe('api', () => {
  afterEach(() => onSessionExpired(null));

  it('sends JSON with the saved token', async () => {
    setToken('abc');
    const fetchMock = mockApi({ 'POST /api/services': [201, { service: { id: '1' } }] });

    const result = await api.post('/services', { name: 'Payments API' });

    expect(result).toEqual({ service: { id: '1' } });
    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(JSON.parse(options.body)).toEqual({ name: 'Payments API' });
  });

  it('throws the details of an API error', async () => {
    mockApi({
      'POST /api/services': [
        400,
        { error: { code: 'VALIDATION_ERROR', message: 'Check it', fields: { name: 'Too short' } } },
      ],
    });

    await expect(api.post('/services', {})).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Check it',
      fields: { name: 'Too short' },
    });
  });

  it('keeps the session when another request is refused while the token is being replaced', async () => {
    const expired = vi.fn();
    onSessionExpired(expired);
    setToken('old');
    mockApi({
      'GET /api/updates': [401, { error: { code: 'UNAUTHENTICATED', message: 'Please log in' } }],
      'POST /api/profile/password': [200, { token: 'new' }],
    });

    await renewToken(async () => {
      const reply = await api.post('/profile/password', {});
      await expect(api.get('/updates')).rejects.toMatchObject({ status: 401 });
      return reply;
    });

    expect(getToken()).toBe('new');
    expect(expired).not.toHaveBeenCalled();
  });

  it('explains a network failure', async () => {
    mockApi({ 'GET /api/services': new TypeError('Failed to fetch') });

    await expect(api.get('/services')).rejects.toMatchObject({
      status: 0,
      message: "Can't reach the server. Please try again.",
    });
  });

  it('treats a reply that is not JSON as the server being unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Bad gateway', { status: 502 })));

    await expect(api.get('/services')).rejects.toMatchObject({
      status: 502,
      message: "Can't reach the server. Please try again.",
    });
  });

  it('ends the session when a saved token is rejected', async () => {
    const listener = vi.fn();
    onSessionExpired(listener);
    setToken('old');
    mockApi({ 'GET /api/services': [401, { error: { code: 'UNAUTHENTICATED', message: 'Log in' } }] });

    await expect(api.get('/services')).rejects.toMatchObject({ status: 401 });

    expect(getToken()).toBeNull();
    expect(listener).toHaveBeenCalledOnce();
  });
});
