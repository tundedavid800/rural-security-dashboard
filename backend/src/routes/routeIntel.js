const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { auditLog } = require('../middleware/audit');
const { query } = require('../config/database');
const { generateFleeingRoutes } = require('../utils/geoUtils');
const logger = require('../utils/logger');

// STRICTLY CLASSIFIED — security command roles only
const CLASSIFIED_ROLES = ['admin', 'security_commander', 'army_liaison', 'police_commander', 'dss_officer'];

router.use(authenticate);
router.use((req, res, next) => {
  if (!CLASSIFIED_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ error: 'Access denied. Classified section — security command only.' });
  }
  next();
});

// Verify PIN before accessing route data
router.post('/verify-pin', async (req, res) => {
  const { pin } = req.body;
  if (!pin || pin.length < 4) return res.status(400).json({ error: 'PIN required' });

  try {
    const result = await query('SELECT security_pin_hash FROM users WHERE id = $1', [req.user.id]);
    const stored = result.rows[0]?.security_pin_hash;

    // If no PIN set, allow default 1234 (admin must update)
    if (!stored) {
      if (pin === '1234') {
        await query('UPDATE users SET pin_verified_at = NOW() WHERE id = $1', [req.user.id]);
        return res.json({ verified: true, message: 'PIN verified. Default PIN active — change via settings.' });
      }
      return res.status(401).json({ error: 'Incorrect PIN' });
    }

    const valid = await bcrypt.compare(pin, stored);
    if (!valid) {
      logger.warn(`Failed PIN attempt by user ${req.user.id} from ${req.ip}`);
      return res.status(401).json({ error: 'Incorrect PIN' });
    }

    await query('UPDATE users SET pin_verified_at = NOW() WHERE id = $1', [req.user.id]);
    res.json({ verified: true });
  } catch (err) {
    logger.error('PIN verify error:', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Check if PIN is currently verified (within last 30 min)
router.get('/pin-status', async (req, res) => {
  try {
    const result = await query('SELECT pin_verified_at FROM users WHERE id = $1', [req.user.id]);
    const verifiedAt = result.rows[0]?.pin_verified_at;
    const isValid = verifiedAt && (Date.now() - new Date(verifiedAt).getTime()) < 30 * 60 * 1000;
    res.json({ pinVerified: isValid });
  } catch (err) {
    res.status(500).json({ error: 'Status check failed' });
  }
});

// Set/change security PIN
router.post('/set-pin', async (req, res) => {
  const { newPin, currentPin } = req.body;
  if (!newPin || !/^\d{4,8}$/.test(newPin)) {
    return res.status(400).json({ error: 'PIN must be 4-8 digits' });
  }

  try {
    const result = await query('SELECT security_pin_hash FROM users WHERE id = $1', [req.user.id]);
    const stored = result.rows[0]?.security_pin_hash;

    if (stored) {
      if (!currentPin) return res.status(400).json({ error: 'Current PIN required to change PIN' });
      const valid = await bcrypt.compare(currentPin, stored);
      if (!valid) return res.status(401).json({ error: 'Current PIN incorrect' });
    }

    const hash = await bcrypt.hash(newPin, 10);
    await query('UPDATE users SET security_pin_hash = $1 WHERE id = $2', [hash, req.user.id]);
    res.json({ message: 'Security PIN updated successfully' });
  } catch (err) {
    logger.error('Set PIN error:', err);
    res.status(500).json({ error: 'Failed to update PIN' });
  }
});

// Get or generate route intelligence for an incident
router.get('/incident/:incidentId', auditLog('ROUTE_INTEL_ACCESSED', 'route_intel'), async (req, res) => {
  const { reason } = req.query;
  const VALID_REASONS = ['interception', 'pursuit', 'blocking', 'intelligence_only'];

  if (!reason || !VALID_REASONS.includes(reason)) {
    return res.status(400).json({
      error: 'Access reason required',
      validReasons: VALID_REASONS,
    });
  }

  // Confirm PIN was verified recently
  const pinResult = await query('SELECT pin_verified_at FROM users WHERE id = $1', [req.user.id]);
  const verifiedAt = pinResult.rows[0]?.pin_verified_at;
  if (!verifiedAt || (Date.now() - new Date(verifiedAt).getTime()) > 30 * 60 * 1000) {
    return res.status(403).json({ error: 'PIN verification required to access classified route data' });
  }

  try {
    const incResult = await query(
      `SELECT i.*, c.latitude as comm_lat, c.longitude as comm_lon, c.name as community_name, c.state, c.lga, c.security_contact_phone
       FROM incidents i JOIN communities c ON c.id = i.community_id WHERE i.id = $1`,
      [req.params.incidentId]
    );
    const incident = incResult.rows[0];
    if (!incident) return res.status(404).json({ error: 'Incident not found' });

    // Check for existing generated route
    let routeResult = await query(
      'SELECT * FROM fleeing_route_intelligence WHERE incident_id = $1 ORDER BY created_at DESC LIMIT 1',
      [incident.id]
    );

    let routeData;
    if (routeResult.rows.length === 0) {
      // Generate new route
      const generated = generateFleeingRoutes(incident);
      const insertResult = await query(
        `INSERT INTO fleeing_route_intelligence
         (incident_id, generated_by, primary_route, secondary_route, tertiary_route, interception_points, analysis_notes, vehicle_type_assumed, estimated_speed_kmh, terrain_notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
        [
          incident.id, req.user.id,
          JSON.stringify(generated.primaryRoute),
          JSON.stringify(generated.secondaryRoute),
          JSON.stringify(generated.tertiaryRoute),
          JSON.stringify(generated.interceptionPoints),
          generated.analysisBasis,
          (incident.vehicle_types || []).join(', ') || 'Unknown',
          generated.estimatedSpeedKmh,
          'Terrain analysis based on approach direction and vehicle type',
        ]
      );
      routeData = insertResult.rows[0];
    } else {
      routeData = routeResult.rows[0];
    }

    // Log access
    await query(
      `INSERT INTO route_access_logs (route_id, accessed_by, access_reason, ip_address, device_info)
       VALUES ($1, $2, $3, $4, $5)`,
      [routeData.id, req.user.id, reason, req.ip, req.headers['user-agent']?.substring(0, 300)]
    );

    res.json({
      route: routeData,
      incident: {
        id: incident.id,
        reference_number: incident.reference_number,
        community_name: incident.community_name,
        state: incident.state,
        lga: incident.lga,
        latitude: incident.latitude || incident.comm_lat,
        longitude: incident.longitude || incident.comm_lon,
        incident_type: incident.incident_type,
        approach_direction: incident.approach_direction,
        vehicle_types: incident.vehicle_types,
        group_name: incident.group_name,
        estimated_persons: incident.estimated_persons,
        incident_at: incident.incident_at,
        security_contact_phone: incident.security_contact_phone,
      },
      viewer: {
        name: req.user.full_name,
        role: req.user.role,
        accessTime: new Date().toISOString(),
        reason,
        ip: req.ip,
      },
    });
  } catch (err) {
    logger.error('Route intel error:', err);
    res.status(500).json({ error: 'Failed to retrieve route intelligence' });
  }
});

// Get access log for a route (admin only)
router.get('/access-log/:routeId', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  try {
    const result = await query(
      `SELECT rl.*, u.full_name, u.role FROM route_access_logs rl
       JOIN users u ON u.id = rl.accessed_by
       WHERE rl.route_id = $1 ORDER BY rl.accessed_at DESC`,
      [req.params.routeId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve access log' });
  }
});

module.exports = router;
