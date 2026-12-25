import mongoose from 'mongoose';
import { ROLES } from '../constants.js';
import { schemaOptions } from '../utils/schemaOptions.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Left out of queries unless asked for with .select('+passwordHash').
    // People who sign in with Google have no password.
    passwordHash: {
      type: String,
      select: false,
      required() {
        return !this.googleId;
      },
    },
    googleId: { type: String, unique: true, sparse: true, select: false },
    // Login tokens from before this moment no longer work.
    passwordChangedAt: { type: Date, select: false },
    resetTokenHash: { type: String, select: false, index: { sparse: true } },
    resetExpiresAt: { type: Date, select: false },
    resetRequestedAt: { type: Date, select: false },
    // When they finished or skipped the tour. It opens by itself until then.
    tourSeenAt: Date,
    // The team name given at sign-up. It is only a label: everyone shares the same incidents.
    workspace: { type: String, trim: true },
    role: { type: String, enum: ROLES, default: 'engineer' },
  },
  schemaOptions,
);

export const User = mongoose.model('User', userSchema);
