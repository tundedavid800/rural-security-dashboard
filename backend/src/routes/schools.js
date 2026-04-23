const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');
const { query } = require('../config/database');
const { haversineKm, schoolSafetyZone } = require('../utils/geoUtils');
const logger = require('../utils/logger');

router.use(authenticate);

router.get('/', async (req, res) => {
  const { lat, lon } = req.query;
  try {
    const result = await query('SELECT * FROM schools WHERE is_active = true ORDER BY state, name');
    let schools = result.rows;
    if (lat && lon) {
      schools = schools
        .map((s) => {
          const dist = haversineKm(parseFloat(lat), parseFloat(lon), parseFloat(s.latitude), parseFloat(s.longitude));
          const zone = schoolSafetyZone(dist);
          return { ...s, distance_km: parseFloat(dist.toFixed(2)), safety_zone: zone };
        })
        .sort((a, b) => a.distance_km - b.distance_km);
    }
    res.json(schools);
  } catch (err) {
    logger.error('Get schools error:', err);
    res.status(500).json({ error: 'Failed to retrieve schools' });
  }
});

router.get('/incident/:incidentId', async (req, res) => {
  try {
    const result = await query(
      `SELECT sa.*, s.name, s.type, s.state, s.lga, s.latitude, s.longitude, s.student_population, s.principal_phone, s.has_designated_safe_room
       FROM school_alerts sa
       JOIN schools s ON s.id = sa.school_id
       WHERE sa.incident_id = $1
       ORDER BY sa.distance_km`,
      [req.params.incidentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve school alerts' });
  }
});

// School safety officer updates status
router.post('/status', auditLog('SCHOOL_STATUS_UPDATE', 'school'), async (req, res) => {
  const { incident_id, school_id, status, notes } = req.body;
  const VALID_STATUSES = ['locked_down', 'evacuating', 'all_clear', 'need_escort'];

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  if (!['admin', 'security_commander', 'school_safety_officer'].includes(req.user.role)) {
    return res.status(403).json({ error: 'School safety officers only' });
  }

  try {
    const result = await query(
      `INSERT INTO school_status_updates (incident_id, school_id, updated_by, status, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [incident_id, school_id, req.user.id, status, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('School status update error:', err);
    res.status(500).json({ error: 'Failed to save status' });
  }
});

// Get all school statuses for an incident (visible to commanders)
router.get('/status/:incidentId', async (req, res) => {
  try {
    const result = await query(
      `SELECT ssu.*, s.name as school_name, s.state, s.lga, s.student_population
       FROM school_status_updates ssu
       JOIN schools s ON s.id = ssu.school_id
       WHERE ssu.incident_id = $1
       ORDER BY ssu.created_at DESC`,
      [req.params.incidentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve school statuses' });
  }
});

module.exports = router;
