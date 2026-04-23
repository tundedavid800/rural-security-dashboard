const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { query } = require('../config/database');
const { generatePDFReport } = require('../services/reportService');
const logger = require('../utils/logger');

router.use(authenticate);
router.use(authorize('reports:read'));

router.get('/generate', async (req, res) => {
  const { from, to, state, format = 'pdf' } = req.query;

  if (!from || !to) {
    return res.status(400).json({ error: 'from and to date parameters are required' });
  }

  try {
    const conditions = [`i.incident_at BETWEEN $1 AND $2`];
    const params = [from, to];
    let idx = 3;

    if (state) { conditions.push(`c.state = $${idx++}`); params.push(state); }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [incidents, summary, byType] = await Promise.all([
      query(`SELECT i.*, c.name as community_name, c.state, c.lga FROM incidents i
             JOIN communities c ON c.id = i.community_id ${where} ORDER BY i.incident_at DESC`, params),
      query(`SELECT COUNT(*) as total,
               SUM(CASE WHEN i.threat_level >= 4 THEN 1 ELSE 0 END) as high_threat,
               SUM(i.casualties_reported) as total_casualties,
               COUNT(DISTINCT i.community_id) as communities_affected
             FROM incidents i JOIN communities c ON c.id = i.community_id ${where}`, params),
      query(`SELECT i.incident_type, COUNT(*) as count FROM incidents i
             JOIN communities c ON c.id = i.community_id ${where} GROUP BY i.incident_type ORDER BY count DESC`, params),
    ]);

    const reportData = {
      period: { from, to },
      state: state || 'All States',
      summary: summary.rows[0],
      incidents: incidents.rows,
      byType: byType.rows,
      generatedAt: new Date().toISOString(),
      generatedBy: req.user.full_name,
    };

    if (format === 'json') {
      return res.json(reportData);
    }

    // Generate PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="security-report-${from}-${to}.pdf"`);
    await generatePDFReport(reportData, res);
  } catch (err) {
    logger.error('Report generation error:', err);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

module.exports = router;
