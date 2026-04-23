const { query } = require('../config/database');
const { emitStatusChange } = require('../services/socketService');
const logger = require('../utils/logger');

async function getCommunities(req, res) {
  const { state, threat_status } = req.query;
  const conditions = [];
  const params = [];
  let idx = 1;

  if (state) { conditions.push(`state = $${idx++}`); params.push(state); }
  if (threat_status) { conditions.push(`threat_status = $${idx++}`); params.push(threat_status); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const result = await query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM incidents i WHERE i.community_id = c.id) as total_incidents,
        (SELECT COUNT(*) FROM incidents i WHERE i.community_id = c.id AND i.incident_at > NOW() - INTERVAL '30 days') as incidents_30d
       FROM communities c ${where}
       ORDER BY c.name`,
      params
    );
    return res.json(result.rows);
  } catch (err) {
    logger.error('Get communities error:', err);
    return res.status(500).json({ error: 'Failed to retrieve communities' });
  }
}

async function getCommunity(req, res) {
  try {
    const [comm, recentIncidents] = await Promise.all([
      query(
        `SELECT c.*,
          (SELECT COUNT(*) FROM incidents i WHERE i.community_id = c.id) as total_incidents
         FROM communities c WHERE c.id = $1`,
        [req.params.id]
      ),
      query(
        `SELECT id, reference_number, incident_type, threat_level, incident_at, description, is_verified
         FROM incidents WHERE community_id = $1
         ORDER BY incident_at DESC LIMIT 10`,
        [req.params.id]
      ),
    ]);

    if (!comm.rows[0]) return res.status(404).json({ error: 'Community not found' });
    return res.json({ ...comm.rows[0], recent_incidents: recentIncidents.rows });
  } catch (err) {
    logger.error('Get community error:', err);
    return res.status(500).json({ error: 'Failed to retrieve community' });
  }
}

async function updateThreatStatus(req, res) {
  const { threat_status } = req.body;
  const valid = ['green', 'yellow', 'red'];
  if (!valid.includes(threat_status)) {
    return res.status(400).json({ error: 'Invalid threat status. Must be green, yellow, or red.' });
  }

  try {
    const result = await query(
      `UPDATE communities SET threat_status = $1 WHERE id = $2 RETURNING *`,
      [threat_status, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Community not found' });

    emitStatusChange({ community: result.rows[0], updatedBy: req.user.id });
    return res.json({ community: result.rows[0], message: 'Threat status updated' });
  } catch (err) {
    logger.error('Update threat status error:', err);
    return res.status(500).json({ error: 'Failed to update threat status' });
  }
}

async function createCommunity(req, res) {
  const {
    code, name, state, lga, ward, latitude, longitude, population,
    security_contact_name, security_contact_phone, security_contact_unit, assigned_force, notes,
  } = req.body;

  if (!code || !name || !state || !lga || !latitude || !longitude) {
    return res.status(400).json({ error: 'code, name, state, lga, latitude, longitude are required' });
  }

  try {
    const result = await query(
      `INSERT INTO communities (code, name, state, lga, ward, latitude, longitude, population,
         security_contact_name, security_contact_phone, security_contact_unit, assigned_force, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [code, name, state, lga, ward, latitude, longitude, population,
        security_contact_name, security_contact_phone, security_contact_unit, assigned_force, notes]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Community code already exists' });
    logger.error('Create community error:', err);
    return res.status(500).json({ error: 'Failed to create community' });
  }
}

async function getCommunityTimeline(req, res) {
  try {
    const result = await query(
      `SELECT i.id, i.reference_number, i.incident_type, i.threat_level, i.incident_at,
              i.description, i.casualties_reported, i.is_verified, i.is_ongoing,
              i.group_name, i.approach_direction
       FROM incidents i
       WHERE i.community_id = $1
       ORDER BY i.incident_at DESC`,
      [req.params.id]
    );
    return res.json(result.rows);
  } catch (err) {
    logger.error('Get timeline error:', err);
    return res.status(500).json({ error: 'Failed to retrieve timeline' });
  }
}

module.exports = { getCommunities, getCommunity, updateThreatStatus, createCommunity, getCommunityTimeline };
