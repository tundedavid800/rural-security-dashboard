const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { emitNewIncident } = require('../services/socketService');
const { triggerAlerts } = require('../services/alertService');
const logger = require('../utils/logger');
const path = require('path');

function generateRefNumber() {
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INC-${ymd}-${rand}`;
}

async function createIncident(req, res) {
  const {
    community_id, incident_type, description, latitude, longitude, location_description,
    group_name, estimated_persons, weapons_observed, vehicle_types,
    approach_direction, approach_coordinates, threat_level, casualties_reported,
    is_ongoing, incident_at,
  } = req.body;

  if (!community_id || !incident_type || !description) {
    return res.status(400).json({ error: 'community_id, incident_type, and description are required' });
  }

  // Community reporters can only report for their assigned community
  if (req.user.role === 'community_reporter' && req.user.assigned_community_id !== community_id) {
    return res.status(403).json({ error: 'You can only report incidents for your assigned community' });
  }

  const evidence_files = req.files?.map((f) => f.filename) || [];

  try {
    const ref = generateRefNumber();
    const result = await query(
      `INSERT INTO incidents (
        id, reference_number, community_id, reported_by, incident_type, description,
        latitude, longitude, location_description, group_name, estimated_persons,
        weapons_observed, vehicle_types, approach_direction, approach_coordinates,
        threat_level, casualties_reported, is_ongoing, evidence_files, incident_at
      ) VALUES (
        uuid_generate_v4(), $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14,
        $15, $16, $17, $18, $19
      ) RETURNING *`,
      [
        ref, community_id, req.user.id, incident_type, description,
        latitude || null, longitude || null, location_description || null,
        group_name || null, estimated_persons || null,
        weapons_observed || [], vehicle_types || [],
        approach_direction || null, approach_coordinates ? JSON.stringify(approach_coordinates) : null,
        threat_level || 3, casualties_reported || 0, is_ongoing || false,
        evidence_files, incident_at || new Date().toISOString(),
      ]
    );

    const incident = result.rows[0];

    // Update community's last incident date and potentially threat status
    await query(
      `UPDATE communities SET last_incident_at = $1,
        threat_status = CASE WHEN $2 >= 4 THEN 'red' WHEN $2 >= 2 THEN 'yellow' ELSE threat_status END
       WHERE id = $3`,
      [incident.incident_at, threat_level || 3, community_id]
    );

    // Fire-and-forget: trigger alerts and socket
    triggerAlerts(incident).catch((err) => logger.error('Alert trigger failed:', err));
    emitNewIncident(incident);

    return res.status(201).json({ incident, message: 'Incident reported. Alerts have been dispatched.' });
  } catch (err) {
    logger.error('Create incident error:', err);
    return res.status(500).json({ error: 'Failed to create incident' });
  }
}

async function getIncidents(req, res) {
  const {
    community_id, incident_type, threat_level, limit = 50, offset = 0,
    from_date, to_date, is_ongoing,
  } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (community_id) { conditions.push(`i.community_id = $${idx++}`); params.push(community_id); }
  if (incident_type) { conditions.push(`i.incident_type = $${idx++}`); params.push(incident_type); }
  if (threat_level) { conditions.push(`i.threat_level >= $${idx++}`); params.push(parseInt(threat_level)); }
  if (from_date) { conditions.push(`i.incident_at >= $${idx++}`); params.push(from_date); }
  if (to_date) { conditions.push(`i.incident_at <= $${idx++}`); params.push(to_date); }
  if (is_ongoing !== undefined) { conditions.push(`i.is_ongoing = $${idx++}`); params.push(is_ongoing === 'true'); }

  // Community reporters see only their community
  if (req.user.role === 'community_reporter') {
    conditions.push(`i.community_id = $${idx++}`);
    params.push(req.user.assigned_community_id);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const result = await query(
      `SELECT i.*, c.name as community_name, c.state, c.lga,
              u.full_name as reporter_name, u.role as reporter_role
       FROM incidents i
       JOIN communities c ON c.id = i.community_id
       JOIN users u ON u.id = i.reported_by
       ${where}
       ORDER BY i.incident_at DESC
       LIMIT $${idx++} OFFSET $${idx}`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM incidents i ${where}`,
      params
    );

    return res.json({
      incidents: result.rows,
      total: parseInt(countResult.rows[0].count),
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (err) {
    logger.error('Get incidents error:', err);
    return res.status(500).json({ error: 'Failed to retrieve incidents' });
  }
}

async function getIncident(req, res) {
  try {
    const result = await query(
      `SELECT i.*, c.name as community_name, c.state, c.lga, c.latitude as comm_lat, c.longitude as comm_lon,
              u.full_name as reporter_name,
              v.full_name as verifier_name
       FROM incidents i
       JOIN communities c ON c.id = i.community_id
       JOIN users u ON u.id = i.reported_by
       LEFT JOIN users v ON v.id = i.verified_by
       WHERE i.id = $1`,
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Incident not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    logger.error('Get incident error:', err);
    return res.status(500).json({ error: 'Failed to retrieve incident' });
  }
}

async function verifyIncident(req, res) {
  try {
    const result = await query(
      `UPDATE incidents SET is_verified = true, verified_by = $1, verified_at = NOW()
       WHERE id = $2 RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Incident not found' });
    return res.json({ incident: result.rows[0], message: 'Incident verified' });
  } catch (err) {
    logger.error('Verify incident error:', err);
    return res.status(500).json({ error: 'Failed to verify incident' });
  }
}

async function getIncidentStats(req, res) {
  try {
    const [typeStats, hourStats, dayStats, monthStats, topCommunities] = await Promise.all([
      query(`SELECT incident_type, COUNT(*) as count FROM incidents GROUP BY incident_type ORDER BY count DESC`),
      query(`SELECT EXTRACT(HOUR FROM incident_at) as hour, COUNT(*) as count FROM incidents GROUP BY hour ORDER BY hour`),
      query(`SELECT EXTRACT(DOW FROM incident_at) as dow, COUNT(*) as count FROM incidents GROUP BY dow ORDER BY dow`),
      query(`SELECT TO_CHAR(incident_at, 'YYYY-MM') as month, COUNT(*) as count FROM incidents GROUP BY month ORDER BY month DESC LIMIT 12`),
      query(`SELECT c.name, c.state, COUNT(i.id) as incidents FROM incidents i JOIN communities c ON c.id = i.community_id GROUP BY c.id, c.name, c.state ORDER BY incidents DESC LIMIT 5`),
    ]);

    return res.json({
      byType: typeStats.rows,
      byHour: hourStats.rows,
      byDayOfWeek: dayStats.rows,
      byMonth: monthStats.rows,
      topCommunities: topCommunities.rows,
    });
  } catch (err) {
    logger.error('Get stats error:', err);
    return res.status(500).json({ error: 'Failed to retrieve statistics' });
  }
}

module.exports = { createIncident, getIncidents, getIncident, verifyIncident, getIncidentStats };
