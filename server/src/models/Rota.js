import mongoose from 'mongoose';
import { schemaOptions } from '../utils/schemaOptions.js';

const { ObjectId } = mongoose.Schema.Types;

const rotaSchema = new mongoose.Schema(
  {
    // There is one rota. The unique key stops two admins creating a second at the same moment.
    key: { type: String, default: 'main', unique: true },
    // In the order they take turns.
    members: [{ type: ObjectId, ref: 'User' }],
    // The shift the first member takes, counted in days since 1970.
    startDay: { type: Number, required: true },
  },
  schemaOptions,
);

export const Rota = mongoose.model('Rota', rotaSchema);
