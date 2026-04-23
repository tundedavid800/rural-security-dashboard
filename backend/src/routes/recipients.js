const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { auditLog } = require('../middleware/audit');
const { query } = require('../config/database');
const logger = require('../utils/logger');

router.use(authenticate);

// Get all recipients (admin/commander only), grouped by alert level
router.get('/', async (req, res) => {
  if (!['admin', 'security_commander'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Admin or Security Commander required' });
  }
  try {
    const result = await query(
      `SELECT * FROM alert_recipients ORDER BY alert_level, escalation_order, name`
    );
    // Group by level
    const grouped = { 1: [], 2: [], 3: [], 4: [] };
    result.rows.forEach((r) => {
      const level = r.alert_level || 1;
      if (grouped[level]) grouped[level].push(r);
    });
    res.json({ recipients: result.rows, byLevel: grouped, total: result.rows.length });
  } catch (err) {
    logger.error('Get recipients error:', err);
    res.status(500).json({ error: 'Failed to retrieve recipients' });
  }
});

// Add recipient
router.post('/', requireRole('admin'), auditLog('RECIPIENT_ADDED', 'recipient'), async (req, res) => {
  const {
    name, title, organization, role_category, phone, secondary_phone,
    whatsapp_number, email, state, lga, alert_level, escalation_order, preferred_contact,
  } = req.body;

  if (!name || !organization || !phone || !role_category) {
    return res.status(400).json({ error: 'name, organization, phone, role_category are required' });
  }

  try {
    const result = await query(
      `INSERT INTO alert_recipients (name, title, organization, role_category, phone, secondary_phone, whatsapp_number, email, state, lga, alert_level, escalation_order, preferred_contact)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [name, title, organization, role_category, phone, secondary_phone, whatsapp_number, email, state, lga, alert_level || 1, escalation_order || 1, preferred_contact || 'sms']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    logger.error('Add recipient error:', err);
    res.status(500).json({ error: 'Failed to add recipient' });
  }
});

// Toggle active
router.patch('/:id/toggle', requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      'UPDATE alert_recipients SET is_active = NOT is_active WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update recipient' });
  }
});

// Get cascade alert log for an incident
router.get('/cascade/:incidentId', async (req, res) => {
  try {
    const result = await query(
      `SELECT ca.*, c.name as community_name, c.state
       FROM cascade_alerts ca
       JOIN communities c ON c.id = ca.community_id
       WHERE ca.incident_id = $1
       ORDER BY ca.distance_km`,
      [req.params.incidentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve cascade log' });
  }
});

module.exports = router;
