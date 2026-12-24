import { findUserByToken } from '../services/authService.js';
import { AppError } from '../utils/AppError.js';

/** Requires a valid `Authorization: Bearer <token>` header and sets `req.user`. */
export async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  const user = scheme === 'Bearer' && token ? await findUserByToken(token) : null;

  if (!user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Please log in to continue');
  }

  req.user = user;
  next();
}
