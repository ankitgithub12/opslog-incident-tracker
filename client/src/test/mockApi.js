import { vi } from 'vitest';

/**
 * Replaces fetch with fixed replies, keyed by "METHOD /path".
 * A reply is [status, body], or an Error to imitate a network failure.
 */
export function mockApi(replies) {
  const fetchMock = vi.fn(async (url, { method = 'GET' } = {}) => {
    const reply = replies[`${method} ${url}`];
    if (!reply) throw new Error(`No mock reply for ${method} ${url}`);
    if (reply instanceof Error) throw reply;
    const [status, body] = reply;
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
