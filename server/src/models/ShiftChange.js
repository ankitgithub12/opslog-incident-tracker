import mongoose from 'mongoose';
import { schemaOptions } from '../utils/schemaOptions.js';

/** Someone other than the rota's choice covering one shift. */
const shiftChangeSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, unique: true },
    // Set back to null rather than deleted, so open pages can see that something changed.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  schemaOptions,
);

export const ShiftChange = mongoose.model('ShiftChange', shiftChangeSchema);
