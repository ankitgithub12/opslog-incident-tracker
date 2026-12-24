import mongoose from 'mongoose';
import { ROLES } from '../constants.js';
import { schemaOptions } from '../utils/schemaOptions.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Left out of queries unless asked for with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'engineer' },
  },
  schemaOptions,
);

export const User = mongoose.model('User', userSchema);
