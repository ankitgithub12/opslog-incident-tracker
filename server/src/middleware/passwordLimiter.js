import { MemoryStore, rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export const MAX_WRONG_PASSWORDS = 5;
const store = new MemoryStore();

/** Stops someone at an unlocked computer from guessing the current password. Counts wrong guesses per person. */
export const passwordLimiter = rateLimit({
  store,
  windowMs: 15 * 60 * 1000,
  limit: MAX_WRONG_PASSWORDS,
  keyGenerator: (req) => req.user.id,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 403,
  handler: (_req, _res, next) => {
    next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many wrong passwords. Try again in 15 minutes.'));
  },
});

/** Forgets every stored count. Tests share one app, so each test starts from zero. */
export const clearPasswordLimiter = () => store.resetAll();
