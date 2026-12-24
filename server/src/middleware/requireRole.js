import { AppError } from '../utils/AppError.js';

/** Allows only the given roles. Must run after `authenticate`. */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'FORBIDDEN', "You don't have permission to do that");
    }
    next();
  };
}
