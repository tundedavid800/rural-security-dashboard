const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { query } = require('../config/database');
const logger = require('../utils/logger');

router.use(authenticate);
router.use(authorize('dashboard:read'));

router.get('/summary', async (req, res) => {
  try {
    const [communities, incidents24h, activeAlerts, redCommunities, recentIncidents] = await Promise.all([
      query(`SELECT threat_status, COUNT(*) as count FROM communities GROUP BY threat_status`),
      query(`SELECT COUNT(*) as count FROM incidents WHERE incident_at > NOW() - INTERVAL '24 hours'`),
      query(`SELECT COUNT(*) as count FROM alerts WHERE status IN ('sent', 'escalated')`),
      query(`SELECT COUNT(*) as count FROM communities WHERE threat_status = 'red'`),
      query(
        `SELECT i.id, i.reference_number, i.incident_type, i.threat_level, i.incident_at,
                i.is_ongoing, i.casualties_reported, i.approach_direction,
                c.name as community_name, c.state, c.latitude, c.longitude, c.threat_status
         FROM incidents i
         JOIN communities c ON c.id = i.community_id
         ORDER BY i.incident_at DESC LIMIT 20`
      ),
    ]);

    const statusMap = {};
    communities.rows.forEach((r) => { statusMap[r.threat_status] = parseInt(r.count); });

    res.json({
      communities: {
        total: Object.values(statusMap).reduce((a, b) => a + b, 0),
        green: statusMap.green || 0,
        yellow: statusMap.yellow || 0,
        red: statusMap.red || 0,
      },
      incidents_24h: parseInt(incidents24h.rows[0].count),
      active_alerts: parseInt(activeAlerts.rows[0].count),
      red_communities: parseInt(redCommunities.rows[0].count),
      recent_incidents: recentIncidents.rows,
    });
  } catch (err) {
    logger.error('Dashboard summary error:', err);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

router.get('/heatmap', async (req, res) => {
  try {
    const result = await query(
      `SELECT c.latitude, c.longitude, c.name, COUNT(i.id) as incident_count,
              MAX(i.threat_level) as max_threat
       FROM communities c
       LEFT JOIN incidents i ON i.community_id = c.id
       GROUP BY c.id, c.latitude, c.longitude, c.name`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load heatmap data' });
  }
});

module.exports = router;
