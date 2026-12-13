const mongoose = require('mongoose');

const INCIDENT_STATUSES = ['open', 'investigating', 'resolved'];
const INCIDENT_SEVERITIES = ['critical', 'high', 'medium', 'low'];
const TIMELINE_TYPES = ['created', 'status_change', 'assignment', 'comment', 'updated'];

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: TIMELINE_TYPES,
      default: 'comment',
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    previousStatus: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: null,
    },
    newStatus: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    service: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      required: true,
      default: 'medium',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
      default: 'open',
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rootCause: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound index optimized for filtered lists and dashboard active-by-severity queries
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ assignee: 1 });
incidentSchema.index({ resolvedAt: 1 });

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = {
  Incident,
  INCIDENT_STATUSES,
  INCIDENT_SEVERITIES,
  TIMELINE_TYPES,
};
