import mongoose from 'mongoose';
import { schemaOptions } from '../utils/schemaOptions.js';

// Compares names without regard to letter case.
export const NAME_COLLATION = { locale: 'en', strength: 2 };

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    // Services are deactivated, never deleted, so old incidents keep a valid reference.
    isActive: { type: Boolean, default: true },
  },
  schemaOptions,
);

serviceSchema.index({ name: 1 }, { unique: true, collation: NAME_COLLATION });

export const Service = mongoose.model('Service', serviceSchema);
