import bcrypt from 'bcryptjs';
import { Incident } from '../models/Incident.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { createToken, hashPassword } from './authService.js';

/** What the profile page shows beyond the user's own details. */
export async function getProfile(userId) {
  const [user, reported, assigned, fixed] = await Promise.all([
    User.findById(userId).select('+passwordHash +googleId'),
    Incident.countDocuments({ reportedBy: userId }),
    Incident.countDocuments({ assignee: userId, status: { $in: ['open', 'investigating'] } }),
    Incident.countDocuments({ assignee: userId, status: { $in: ['resolved', 'closed'] } }),
  ]);
  return {
    signIn: { password: Boolean(user.passwordHash), google: Boolean(user.googleId) },
    incidents: { reported, assigned, fixed },
  };
}

export function updateProfile(userId, { name, workspace }) {
  const changes = workspace ? { $set: { name, workspace } } : { $set: { name }, $unset: { workspace: 1 } };
  return User.findByIdAndUpdate(userId, changes, { returnDocument: 'after' });
}

/** Leaves `updatedAt` alone, because nobody else's page needs to change. */
export const markTourSeen = (userId) =>
  User.updateOne({ _id: userId }, { tourSeenAt: new Date() }, { timestamps: false });

/** Ends every session, then returns a new token so the person making the change stays logged in. */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const { passwordHash } = await User.findById(userId).select('+passwordHash');
  if (!passwordHash) {
    throw new AppError(409, 'NO_PASSWORD', 'You log in with Google. Ask for an email link to add a password.');
  }
  // Not a 401, which would tell the page that the session has ended.
  const wrongPassword = new AppError(403, 'WRONG_PASSWORD', 'Please check the highlighted fields', {
    currentPassword: 'This is not your current password',
  });
  if (!(await bcrypt.compare(currentPassword, passwordHash))) throw wrongPassword;

  // Matching the old hash means that of two changes at once, only the first is saved.
  const user = await User.findOneAndUpdate(
    { _id: userId, passwordHash },
    {
      $set: { passwordHash: await hashPassword(newPassword), passwordChangedAt: Date.now() },
      // An unused reset link must not undo this change.
      $unset: { resetTokenHash: 1, resetExpiresAt: 1 },
    },
  );
  if (!user) throw wrongPassword;
  return createToken(userId);
}
