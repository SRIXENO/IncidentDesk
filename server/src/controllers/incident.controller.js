const incidentService = require('../services/incident.service');

async function createIncident(req, res, next) {
  try {
    const incident = await incidentService.createIncident(req.body, req.user);
    res.status(201).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
}

async function listIncidents(req, res, next) {
  try {
    const result = await incidentService.listIncidents(req.query);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function getIncidentById(req, res, next) {
  try {
    const incident = await incidentService.getIncidentById(req.params.id);
    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
}

async function updateIncident(req, res, next) {
  try {
    const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
}

async function addTimelineEntry(req, res, next) {
  try {
    const incident = await incidentService.addTimelineEntry(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
}

async function deleteIncident(req, res, next) {
  try {
    const result = await incidentService.deleteIncident(req.params.id);
    res.status(200).json({ success: true, message: 'Incident deleted', data: result });
  } catch (error) {
    next(error);
  }
}

async function getDashboardStats(_req, res, next) {
  try {
    const stats = await incidentService.getDashboardStats();
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  addTimelineEntry,
  deleteIncident,
  getDashboardStats,
};
