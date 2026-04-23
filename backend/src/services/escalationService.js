const { query } = require('../config/database');
const { sendBulkSMS } = require('./smsService');
const logger = require('../utils/logger');

const ESCALATION_CHAIN = [
  '1_community', '2_police', '3_army', '4_dss', '5_federal',
];

const escalationTimers = new Map();

function scheduleEscalation(alertId, timeoutMs) {
  const timer = setTimeout(async () => {
    escalationTimers.delete(alertId);
    await performEscalation(alertId);
  }, timeoutMs);

  escalationTimers.set(alertId, timer);
  logger.info(`Escalation scheduled for alert ${alertId} in ${timeoutMs / 60000} minutes`);
}

function cancelEscalation(alertId) {
  const timer = escalationTimers.get(alertId);
  if (timer) {
    clearTimeout(timer);
    escalationTimers.delete(alertId);
    logger.info(`Escalation cancelled for alert ${alertId} (acknowledged)`);
  }
}

async function performEscalation(alertId) {
  try {
    const result = await query(
      `SELECT a.*, c.name as community_name, c.state, i.reference_number, i.incident_type
       FROM alerts a
       JOIN communities c ON c.id = a.community_id
       JOIN incidents i ON i.id = a.incident_id
       WHERE a.id = $1`,
      [alertId]
    );

    const alert = result.rows[0];
    if (!alert) return;

    // Don't escalate if already acknowledged or resolved
    if (['acknowledged', 'resolved'].includes(alert.status)) {
      logger.info(`Escalation skipped for alert ${alertId} — already ${alert.status}`);
      return;
    }

    const currentLevel = alert.escalation_level;
    const currentIdx = ESCALATION_CHAIN.indexOf(currentLevel);
    if (currentIdx >= ESCALATION_CHAIN.length - 1) {
      logger.warn(`Alert ${alertId} already at maximum escalation level (federal)`);
      return;
    }

    const nextLevel = ESCALATION_CHAIN[currentIdx + 1];
    const levelLabel = nextLevel.split('_').slice(1).join(' ').toUpperCase();

    // Get next-level recipients
    const recipientsResult = await query(
      `SELECT phone FROM alert_recipients
       WHERE is_active = true AND escalation_order = $1 AND (state = $2 OR state IS NULL)`,
      [currentIdx + 2, alert.state]
    );

    const phones = recipientsResult.rows.map((r) => r.phone);
    if (phones.length > 0) {
      const escalationMessage = [
        `🔴 ESCALATED SECURITY ALERT — LEVEL: ${levelLabel}`,
        `Community: ${alert.community_name}, ${alert.state}`,
        `Original Alert: ${alert.reference_number || alertId}`,
        `Type: ${alert.incident_type?.replace(/_/g, ' ').toUpperCase()}`,
        `NO RESPONSE received within 5 minutes.`,
        `IMMEDIATE ACTION REQUIRED.`,
        `Ref: Alert-${alertId.substring(0, 8)}`,
      ].join('\n');

      await sendBulkSMS(phones, escalationMessage);
      logger.info(`Alert ${alertId} escalated to ${nextLevel}: ${phones.length} recipients notified`);
    }

    // Update alert escalation level
    await query(
      `UPDATE alerts SET escalation_level = $1, escalated_at = NOW(), status = 'escalated' WHERE id = $2`,
      [nextLevel, alertId]
    );

    // Schedule next escalation if still not at top
    if (currentIdx + 1 < ESCALATION_CHAIN.length - 1) {
      const nextTimeout = (parseInt(process.env.ESCALATION_TIMEOUT_MINUTES) || 5) * 60 * 1000;
      scheduleEscalation(alertId, nextTimeout);
    }
  } catch (err) {
    logger.error(`Escalation error for alert ${alertId}:`, err);
  }
}

module.exports = { scheduleEscalation, cancelEscalation, performEscalation };
