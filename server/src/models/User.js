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
    // The team name given at sign-up. It is only a label: everyone shares the same incidents.
    workspace: { type: String, trim: true },
    role: { type: String, enum: ROLES, default: 'engineer' },
  },
  schemaOptions,
);

export const User = mongoose.model('User', userSchema);
