import { MemoryStore, rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export const MAX_RESET_REQUESTS = 5;
const store = new MemoryStore();

/** Limits how many reset emails one IP address can ask for, for real accounts or not. */
export const resetLimiter = rateLimit({
  store,
  windowMs: 15 * 60 * 1000,
  limit: MAX_RESET_REQUESTS,
  handler: (_req, _res, next) => {
    next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many reset requests. Try again in 15 minutes.'));
  },
});

/** Forgets every stored count. Tests share one app, so each test starts from zero. */
export const clearResetLimiter = () => store.resetAll();
