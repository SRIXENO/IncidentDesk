const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const incidentRoutes = require('./incident.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    service: 'incidentdesk-api',
    database: dbReady ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

router.use('/auth', authRoutes);
router.use('/incidents', incidentRoutes);

module.exports = router;
