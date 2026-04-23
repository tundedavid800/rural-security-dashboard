const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../middleware/audit');
const { query } = require('../config/database');
const { acknowledgeAlert } = require('../services/alertService');
const { cancelEscalation } = require('../services/escalationService');
const logger = require('../utils/logger');

router.use(authenticate);

// Get all alerts
router.get('/', authorize('alerts:read'), async (req, res) => {
  try {
    const result = await query(
      `SELECT a.*, c.name as community_name, c.state, i.reference_number, i.incident_type
       FROM alerts a
       JOIN communities c ON c.id = a.community_id
       JOIN incidents i ON i.id = a.incident_id
       ORDER BY a.sent_at DESC LIMIT 100`
    );
    res.json(result.rows);
  } catch (err) {
    logger.error('Get alerts error:', err);
    res.status(500).json({ error: 'Failed to retrieve alerts' });
  }
});

// Acknowledge alert
router.post('/:id/acknowledge',
  authorize('alerts:acknowledge'),
  auditLog('ALERT_ACKNOWLEDGED', 'alert'),
  async (req, res) => {
    try {
      const { name, role, message } = req.body;
      await acknowledgeAlert(req.params.id, req.user.id, { name, role, message });
      cancelEscalation(req.params.id);
      res.json({ message: 'Alert acknowledged. Escalation cancelled.' });
    } catch (err) {
      logger.error('Acknowledge alert route error:', err);
      res.status(500).json({ error: 'Failed to acknowledge alert' });
    }
  }
);

// Get alert recipients
router.get('/recipients', authorize('alerts:read'), async (req, res) => {
  try {
    const result = await query('SELECT * FROM alert_recipients WHERE is_active = true ORDER BY escalation_order, name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve recipients' });
  }
});

module.exports = router;
