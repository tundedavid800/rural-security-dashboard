const { query } = require('../config/database');
const { sendBulkSMS, sendWhatsApp } = require('./smsService');
const { scheduleEscalation } = require('./escalationService');
const { runCascadeAlerts } = require('./cascadeAlertService');
const { triggerHospitalAlerts } = require('./hospitalAlertService');
const { triggerSchoolAlerts } = require('./schoolAlertService');
const logger = require('../utils/logger');

const THREAT_LEVELS = { 1: 'LOW', 2: 'LOW-MEDIUM', 3: 'MEDIUM', 4: 'HIGH', 5: 'CRITICAL' };

function buildAlertMessage(incident, community) {
  const level = THREAT_LEVELS[incident.threat_level] || 'UNKNOWN';
  const coords = incident.latitude && incident.longitude
    ? `GPS: ${incident.latitude}, ${incident.longitude}`
    : `GPS: ${community.latitude}, ${community.longitude}`;

  return [
    `🚨 SECURITY ALERT - ${level} THREAT`,
    `Community: ${community.name}, ${community.lga} LGA, ${community.state} State`,
    coords,
    `Type: ${incident.incident_type.replace(/_/g, ' ').toUpperCase()}`,
    `Time: ${new Date(incident.incident_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}`,
    incident.approach_direction ? `Approach: ${incident.approach_direction}` : null,
    incident.group_name ? `Group: ${incident.group_name}` : null,
    incident.estimated_persons ? `Estimated persons: ${incident.estimated_persons}` : null,
    incident.casualties_reported > 0 ? `Casualties reported: ${incident.casualties_reported}` : null,
    `Ref: ${incident.reference_number}`,
    `Report via Rural Security Dashboard`,
  ].filter(Boolean).join('\n');
}

async function triggerAlerts(incident) {
  try {
    // Get community info
    const commResult = await query('SELECT * FROM communities WHERE id = $1', [incident.community_id]);
    const community = commResult.rows[0];
    if (!community) throw new Error('Community not found for alert');

    // Get alert recipients for this state + national
    const recipientsResult = await query(
      `SELECT * FROM alert_recipients
       WHERE is_active = true AND (state = $1 OR state IS NULL)
       ORDER BY escalation_order`,
      [community.state]
    );
    const recipients = recipientsResult.rows;

    const message = buildAlertMessage(incident, community);

    const phoneNumbers = recipients.map((r) => r.phone).filter(Boolean);
    const whatsappNumbers = recipients.map((r) => r.whatsapp_number).filter(Boolean);

    // Send SMS alerts
    let smsCount = 0;
    let waCount = 0;
    try {
      const smsResult = await sendBulkSMS(phoneNumbers, message);
      smsCount = smsResult.sent;
    } catch (err) {
      logger.error('Bulk SMS send error:', err.message);
    }

    // Send WhatsApp alerts (secondary layer)
    await Promise.allSettled(
      whatsappNumbers.map(async (num) => {
        try {
          await sendWhatsApp(num, message);
          waCount++;
        } catch (err) {
          logger.warn(`WhatsApp failed to ${num}:`, err.message);
        }
      })
    );

    // Log alert in DB
    const alertResult = await query(
      `INSERT INTO alerts (incident_id, community_id, status, escalation_level, recipients, message_body, sms_count, whatsapp_count)
       VALUES ($1, $2, 'sent', '1_community', $3, $4, $5, $6) RETURNING id`,
      [incident.id, incident.community_id, JSON.stringify(recipients.map((r) => ({ id: r.id, name: r.name, org: r.organization }))),
        message, smsCount, waCount]
    );

    const alertId = alertResult.rows[0].id;
    logger.info(`Alert ${alertId} dispatched: ${smsCount} SMS, ${waCount} WhatsApp for incident ${incident.reference_number}`);

    // Schedule escalation if no acknowledgment within timeout
    const timeoutMs = (parseInt(process.env.ESCALATION_TIMEOUT_MINUTES) || 5) * 60 * 1000;
    scheduleEscalation(alertId, timeoutMs);

    // Upgrades 6, 7, 8 — fire-and-forget parallel dispatch
    Promise.allSettled([
      runCascadeAlerts(incident),
      triggerHospitalAlerts(incident),
      triggerSchoolAlerts(incident),
    ]).then((results) => {
      results.forEach((r, i) => {
        if (r.status === 'rejected') logger.error(`Parallel alert ${i} failed:`, r.reason?.message);
      });
    });

    return alertId;
  } catch (err) {
    logger.error('triggerAlerts error:', err);
    throw err;
  }
}

async function acknowledgeAlert(alertId, userId, acknowledgmentData) {
  try {
    await query(
      `UPDATE alerts SET status = 'acknowledged', acknowledged_at = NOW(), acknowledged_by = $1 WHERE id = $2`,
      [userId, alertId]
    );

    await query(
      `INSERT INTO alert_acknowledgments (alert_id, acknowledged_by_name, acknowledged_by_role, message)
       VALUES ($1, $2, $3, $4)`,
      [alertId, acknowledgmentData.name, acknowledgmentData.role, acknowledgmentData.message]
    );

    logger.info(`Alert ${alertId} acknowledged by user ${userId}`);
  } catch (err) {
    logger.error('Acknowledge alert error:', err);
    throw err;
  }
}

module.exports = { triggerAlerts, acknowledgeAlert, buildAlertMessage };
