import mongoose from 'mongoose';
import { NOTIFICATION_TYPES, STATUSES } from '../constants.js';
import { schemaOptions } from '../utils/schemaOptions.js';

const { ObjectId } = mongoose.Schema.Types;
const THIRTY_DAYS = 30 * 24 * 60 * 60;

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    actor: { type: ObjectId, ref: 'User', required: true },
    incident: { type: ObjectId, ref: 'Incident', required: true },
    // The new status, for status changes.
    status: { type: String, enum: STATUSES },
    read: { type: Boolean, default: false },
  },
  schemaOptions,
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, read: 1 });
// MongoDB deletes old notifications by itself. The incident timeline keeps the full history.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: THIRTY_DAYS });

export const Notification = mongoose.model('Notification', notificationSchema);
