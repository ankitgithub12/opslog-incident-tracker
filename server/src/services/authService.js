import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { getGoogleProfile } from './googleService.js';

const HASH_COST = 10;
// Compared against when the email is unknown, so both failures take a similar time.
const PLACEHOLDER_HASH = bcrypt.hashSync('placeholder', HASH_COST);

/** The token holds only the user's ID. Their role is looked up on each request. */
export function createToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: env.JWT_EXPIRES_IN });
}

export const hashPassword = (password) => bcrypt.hash(password, HASH_COST);

export async function register({ password, ...details }) {
  const passwordHash = await hashPassword(password);
  // A repeated email is caught by the unique index, which also covers simultaneous requests.
  const user = await User.create({ ...details, passwordHash });
  return { token: createToken(user.id), user };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? PLACEHOLDER_HASH);

  // Without a saved hash the check above used the placeholder, so its result must not count.
  if (!user?.passwordHash || !passwordMatches) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Incorrect email or password');
  }
  return { token: createToken(user.id), user };
}

/** Logs in with Google, creating the account the first time. */
export async function loginWithGoogle(code) {
  const profile = await getGoogleProfile(code);
  let user = await User.findOne({ googleId: profile.googleId });
  if (!user) {
    try {
      user = await User.create(profile);
    } catch (err) {
      if (err.code !== 11000) throw err;
      // Either this sign-in was sent twice at once, or the email belongs to a password account.
      // Emails aren't checked at registration, so joining the two could share one account with a stranger.
      user = await User.findOne({ googleId: profile.googleId });
      if (!user) throw new AppError(409, 'DUPLICATE', 'This email already has an account. Log in with your password.');
    }
  }
  return { token: createToken(user.id), user };
}

/**
 * Returns the token's user, or null if the token is invalid, expired, belongs to a deleted user
 * or was made before their password changed.
 */
export async function findUserByToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  // Tokens record whole seconds, so one made in the same second as the change still counts.
  const endOfSecond = new Date((payload.iat + 1) * 1000);
  return User.findOne({
    _id: payload.sub,
    $or: [{ passwordChangedAt: null }, { passwordChangedAt: { $lt: endOfSecond } }],
  });
}

/** Only what the assignee picker needs, so email addresses stay private. */
export function listUsers() {
  return User.find().select('name role').sort({ name: 1, _id: 1 });
}
