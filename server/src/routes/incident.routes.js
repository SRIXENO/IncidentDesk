const express = require('express');
const incidentController = require('../controllers/incident.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createIncidentSchema,
  updateIncidentSchema,
  incidentIdParamSchema,
  addTimelineEntrySchema,
  listIncidentsSchema,
} = require('../validators/incident.validator');

const router = express.Router();

// All incident endpoints require authentication
router.use(authenticate);

// IMPORTANT: /stats must be registered before /:id
router.get('/stats', incidentController.getDashboardStats);

router.get('/', validate(listIncidentsSchema), incidentController.listIncidents);
router.post('/', validate(createIncidentSchema), incidentController.createIncident);
router.get('/:id', validate(incidentIdParamSchema), incidentController.getIncidentById);
router.patch('/:id', validate(updateIncidentSchema), incidentController.updateIncident);
router.post('/:id/timeline', validate(addTimelineEntrySchema), incidentController.addTimelineEntry);

// Admin-only destructive action
router.delete(
  '/:id',
  authorize('admin'),
  validate(incidentIdParamSchema),
  incidentController.deleteIncident
);

module.exports = router;
