const { z } = require('zod');
const { INCIDENT_SEVERITIES, INCIDENT_STATUSES } = require('../models/Incident');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdField = z.string().regex(objectIdRegex, 'Invalid ID format');

const emptyToUndefined = (schema) =>
  z.preprocess((val) => (val === '' ? undefined : val), schema);

const nullableObjectId = z.preprocess(
  (val) => (val === '' ? null : val),
  objectIdField.nullable().optional()
);

const createIncidentSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
    description: z.string().trim().max(3000).optional().default(''),
    service: z.string().trim().min(2, 'Service name is required').max(80),
    severity: z.enum(INCIDENT_SEVERITIES).default('medium'),
    assignee: nullableObjectId,
  }),
});

const updateIncidentSchema = z.object({
  params: z.object({
    id: objectIdField,
  }),
  body: z
    .object({
      title: z.string().trim().min(3).max(160).optional(),
      description: z.string().trim().max(3000).optional(),
      service: z.string().trim().min(2).max(80).optional(),
      severity: z.enum(INCIDENT_SEVERITIES).optional(),
      status: z.enum(INCIDENT_STATUSES).optional(),
      assignee: nullableObjectId,
      rootCause: z.string().trim().max(2000).optional(),
      statusNote: z.string().trim().max(500).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

const incidentIdParamSchema = z.object({
  params: z.object({
    id: objectIdField,
  }),
});

const addTimelineEntrySchema = z.object({
  params: z.object({
    id: objectIdField,
  }),
  body: z.object({
    message: z.string().trim().min(2, 'Update message is required').max(1000),
  }),
});

const listIncidentsSchema = z.object({
  query: z.object({
    search: emptyToUndefined(z.string().trim().max(100).optional()),
    status: emptyToUndefined(z.enum(INCIDENT_STATUSES).optional()),
    severity: emptyToUndefined(z.enum(INCIDENT_SEVERITIES).optional()),
    service: emptyToUndefined(z.string().trim().max(80).optional()),
    assignee: emptyToUndefined(z.union([objectIdField, z.literal('unassigned')]).optional()),
    sortBy: emptyToUndefined(
      z.enum(['createdAt', 'updatedAt', 'severity', 'status']).optional().default('createdAt')
    ),
    sortOrder: emptyToUndefined(z.enum(['asc', 'desc']).optional().default('desc')),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  }),
});

module.exports = {
  createIncidentSchema,
  updateIncidentSchema,
  incidentIdParamSchema,
  addTimelineEntrySchema,
  listIncidentsSchema,
};
