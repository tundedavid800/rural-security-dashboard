const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../middleware/audit');
const { query } = require('../config/database');
const { haversineKm } = require('../utils/geoUtils');
const logger = require('../utils/logger');

router.use(authenticate);

// List hospitals, optionally with distance from a point
router.get('/', async (req, res) => {
  const { lat, lon } = req.query;
  try {
    const result = await query('SELECT * FROM hospitals WHERE is_active = true ORDER BY state, name');
    let hospitals = result.rows;
    if (lat && lon) {
      hospitals = hospitals
        .map((h) => ({ ...h, distance_km: parseFloat(haversineKm(parseFloat(lat), parseFloat(lon), parseFloat(h.latitude), parseFloat(h.longitude)).toFixed(2)) }))
        .sort((a, b) => a.distance_km - b.distance_km);
    }
    res.json(hospitals);
  } catch (err) {
    logger.error('Get hospitals error:', err);
    res.status(500).json({ error: 'Failed to retrieve hospitals' });
  }
});

// Get hospitals alerted for an incident
router.get('/incident/:incidentId', async (req, res) => {
  try {
    const result = await query(
      `SELECT ha.*, h.name, h.type, h.state, h.lga, h.latitude, h.longitude, h.emergency_phone, h.bed_capacity, h.has_surgery, h.has_icu
       FROM hospital_alerts ha
       JOIN hospitals h ON h.id = ha.hospital_id
       WHERE ha.incident_id = $1
       ORDER BY ha.distance_km`,
      [req.params.incidentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve hospital alerts' });
  }
});

// Hospital staff updates casualties
router.post('/update', authorize('dashboard:read'), auditLog('HOSPITAL_UPDATE', 'hospital'), async (req, res) => {
  const { incident_id, hospital_id, casualties_received, blood_types_needed, requesting_air_evacuation, notes } = req.body;

  // Medical responders and admins only
  if (!['admin', 'security_commander', 'medical_responder'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Medical responders only' });
  }

  try {
    const result = await query(
      `INSERT INTO hospital_status_updates (incident_id, hospital_id, updated_by, casualties_received, blood_types_needed, requesting_air_evacuation, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [incident_id, hospital_id, req.user.id, casualties_received || 0, blood_types_needed || [], requesting_air_evacuation || false, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('Hospital update error:', err);
    res.status(500).json({ error: 'Failed to save update' });
  }
});

module.exports = router;
