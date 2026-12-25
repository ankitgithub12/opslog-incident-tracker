import { createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from './authService.js';
import { sendResetEmail } from './emailService.js';

const MINUTE = 60_000;
const LINK_LASTS_MS = 30 * MINUTE;
const WAIT_BETWEEN_EMAILS_MS = MINUTE;

// Only the hash is saved, so someone who reads the database can't use the links.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

async function createAndSendLink(email) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  // One write checks the wait and saves the link, so repeated clicks can't flood an inbox.
  const user = await User.findOneAndUpdate(
    { email, $or: [{ resetRequestedAt: null }, { resetRequestedAt: { $lte: now - WAIT_BETWEEN_EMAILS_MS } }] },
    { resetTokenHash: hashToken(token), resetExpiresAt: now + LINK_LASTS_MS, resetRequestedAt: now },
  );
  if (user) await sendResetEmail(user, `${env.CLIENT_ORIGIN}/reset-password?token=${token}`);
}

/**
 * Starts sending a link and returns straight away. Waiting for the email would make the reply
 * slower for real accounts, which would show who is registered.
 */
export function requestReset(email) {
  if (!env.BREVO_API_KEY) {
    throw new AppError(503, 'EMAIL_NOT_CONNECTED', "Password reset isn't available yet.");
  }
  createAndSendLink(email).catch((err) => console.error(`Could not send a password reset email: ${err.message}`));
}

/** Matching and clearing the link in one write means it can only be used once. */
export async function resetPassword({ token, password }) {
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashToken(token), resetExpiresAt: { $gt: Date.now() } },
    {
      $set: { passwordHash: await hashPassword(password), passwordChangedAt: Date.now() },
      $unset: { resetTokenHash: 1, resetExpiresAt: 1 },
    },
  );
  if (!user) {
    throw new AppError(400, 'INVALID_LINK', 'This link has expired or was already used. Please ask for a new one.');
  }
}
