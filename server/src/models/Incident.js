import mongoose from 'mongoose';
import { SEVERITIES, STATUSES, TIMELINE_TYPES } from '../constants.js';
import { schemaOptions } from '../utils/schemaOptions.js';

const { ObjectId } = mongoose.Schema.Types;

const timelineEntrySchema = new mongoose.Schema(
  {
    type: { type: String, enum: TIMELINE_TYPES, required: true },
    actor: { type: ObjectId, ref: 'User', required: true },
    message: String,
    // The old and new value, for status changes and assignments.
    from: String,
    to: String,
    at: { type: Date, default: Date.now },
  },
  { toJSON: schemaOptions.toJSON },
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: 'open' },
    service: { type: ObjectId, ref: 'Service', required: true },
    reportedBy: { type: ObjectId, ref: 'User', required: true },
    assignee: { type: ObjectId, ref: 'User', default: null },
    rootCause: { type: String, trim: true, minlength: 10, maxlength: 2000, default: null },
    resolvedAt: { type: Date, default: null },
    // Embedded, so an incident and its history are always saved in one write.
    timeline: [timelineEntrySchema],
  },
  schemaOptions,
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ updatedAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
