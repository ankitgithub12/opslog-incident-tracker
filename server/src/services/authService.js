import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const HASH_COST = 10;
// Compared against when the email is unknown, so both failures take a similar time.
const PLACEHOLDER_HASH = bcrypt.hashSync('placeholder', HASH_COST);

/** The token holds only the user's ID. Their role is looked up on each request. */
export function createToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: env.JWT_EXPIRES_IN });
}

export async function register({ password, ...details }) {
  const passwordHash = await bcrypt.hash(password, HASH_COST);
  // A repeated email is caught by the unique index, which also covers simultaneous requests.
  const user = await User.create({ ...details, passwordHash });
  return { token: createToken(user.id), user };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? PLACEHOLDER_HASH);

  if (!user || !passwordMatches) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Incorrect email or password');
  }
  return { token: createToken(user.id), user };
}

/** Returns the token's user, or null if the token is invalid, expired or belongs to a deleted user. */
export async function findUserByToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  return User.findById(payload.sub);
}

/** Only what the assignee picker needs, so email addresses stay private. */
export function listUsers() {
  return User.find().select('name role').sort({ name: 1, _id: 1 });
}
