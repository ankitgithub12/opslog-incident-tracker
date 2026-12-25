const TOKEN_KEY = 'opslog.token';
const UNREACHABLE = "Can't reach the server. Please try again.";

let sessionExpiredListener = null;
let renewing = false;

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

/**
 * Runs a request that ends the current session and replies with a new token.
 * Other requests may be refused meanwhile, which must not log the person out.
 */
export async function renewToken(request) {
  renewing = true;
  try {
    setToken((await request()).token);
  } finally {
    renewing = false;
  }
}

/** Registers the one function to call when the server rejects the saved token. */
export function onSessionExpired(listener) {
  sessionExpiredListener = listener;
}

/** Calls `listener` when another tab logs in or out. Returns a function that stops listening. */
export function onOtherTabSession(listener) {
  const handle = (event) => {
    // The key is null when all storage is cleared.
    if (event.key === TOKEN_KEY || event.key === null) listener();
  };
  window.addEventListener('storage', handle);
  return () => window.removeEventListener('storage', handle);
}

/** Any failed request. `status` is 0 when no reply arrived. */
export class ApiError extends Error {
  constructor(status, { code, message, fields } = {}) {
    super(message ?? UNREACHABLE);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields ?? {};
  }
}

async function request(method, path, body) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: JSON.stringify(body) });
  } catch {
    throw new ApiError(0);
  }

  // A proxy in front of a stopped API replies with plain text or an empty body.
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  // Skip this if the user has logged in again since the request was sent.
  if (response.status === 401 && !renewing && token && token === getToken()) {
    clearToken();
    sessionExpiredListener?.();
  }
  throw new ApiError(response.status, data?.error);
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
};
