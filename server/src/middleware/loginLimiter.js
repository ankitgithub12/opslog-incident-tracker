import { MemoryStore, rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

const MAX_LOGIN_ATTEMPTS = 5;
const TIME_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const store = new MemoryStore();

/**
 * Counts failed logins per IP address. A hit is recorded as the request arrives and
 * undone once the response shows it was not a failure, so only 401 responses count:
 * successful logins and validation errors leave the count untouched.
 */
const loginLimiter = rateLimit({
  store,
  windowMs: TIME_WINDOW_MS,
  limit: MAX_LOGIN_ATTEMPTS,
  // Only a failed password check (401) should count towards the limit.
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
  handler: (_req, _res, next) => {
    next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed logins. Try again in 15 minutes.'));
  },
});

/** Forgets every stored count. Tests share one app, so each test starts from zero. */
export function resetLoginLimiter() {
  return store.resetAll();
}

export { MAX_LOGIN_ATTEMPTS, TIME_WINDOW_MS, loginLimiter };
