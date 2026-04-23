const { query } = require('../config/database');
const { haversineKm, cascadeZone } = require('../utils/geoUtils');
const { sendBulkSMS, sendWhatsApp } = require('./smsService');
const logger = require('../utils/logger');

function buildCascadeMessage(community, attackCommunity, distKm, zone, incidentType) {
  const typeLabel = (incidentType || 'security incident').replace(/_/g, ' ').toUpperCase();
  const dist = distKm.toFixed(1);

  if (zone === 'immediate') {
    return [
      `🚨 DANGER ALERT — RURAL SECURITY SYSTEM`,
      `${typeLabel} reported ${dist}km from ${community.name}.`,
      `Attack location: ${attackCommunity.name}, ${attackCommunity.lga} LGA, ${attackCommunity.state}`,
      `LOCK DOWN IMMEDIATELY. Armed response activated.`,
      `Contact military: ${attackCommunity.security_contact_phone || 'See dashboard'}`,
      `GPS: ${attackCommunity.latitude}, ${attackCommunity.longitude}`,
    ].join('\n');
  }
  if (zone === 'warning') {
    return [
      `⚠️ WARNING — RURAL SECURITY SYSTEM`,
      `Security attack reported ${dist}km from ${community.name}.`,
      `Attack at: ${attackCommunity.name}, ${attackCommunity.state} State`,
      `INCREASE VIGILANCE. Vigilante to full alert.`,
      `GPS of attack: ${attackCommunity.latitude}, ${attackCommunity.longitude}`,
      `Await further updates from security command.`,
    ].join('\n');
  }
  return [
    `📢 SECURITY NOTICE — RURAL SECURITY SYSTEM`,
    `Incident reported ${dist}km from ${community.name}.`,
    `Location: ${attackCommunity.name}, ${attackCommunity.state}`,
    `Monitor situation. No immediate action required.`,
  ].join('\n');
}

async function runCascadeAlerts(incident) {
  const attackLat = parseFloat(incident.latitude) || null;
  const attackLon = parseFloat(incident.longitude) || null;

  // Get attack community coordinates
  const commResult = await query('SELECT * FROM communities WHERE id = $1', [incident.community_id]);
  const attackCommunity = commResult.rows[0];
  if (!attackCommunity) return;

  const refLat = attackLat || parseFloat(attackCommunity.latitude);
  const refLon = attackLon || parseFloat(attackCommunity.longitude);

  // Get all OTHER communities with their contacts
  const allResult = await query(
    `SELECT c.*, u.phone as reporter_phone
     FROM communities c
     LEFT JOIN users u ON u.assigned_community_id = c.id AND u.role = 'community_reporter'
     WHERE c.id != $1`,
    [incident.community_id]
  );

  const cascadeItems = [];

  for (const community of allResult.rows) {
    const distKm = haversineKm(
      refLat, refLon,
      parseFloat(community.latitude), parseFloat(community.longitude)
    );
    const zoneInfo = cascadeZone(distKm);
    if (!zoneInfo) continue; // outside 80km

    const message = buildCascadeMessage(community, attackCommunity, distKm, zoneInfo.zone, incident.incident_type);

    // Collect phones to notify
    const phones = [community.security_contact_phone].filter(Boolean);

    // Get vigilante commander for this community from recipients table
    const vigilanteResult = await query(
      `SELECT phone FROM alert_recipients WHERE (lga = $1 OR state = $2) AND role_category = 'community_leader' AND is_active = true LIMIT 3`,
      [community.lga, community.state]
    );
    vigilanteResult.rows.forEach((r) => { if (r.phone) phones.push(r.phone); });

    try {
      await sendBulkSMS([...new Set(phones)], message);
    } catch (err) {
      logger.warn(`Cascade SMS failed for ${community.name}:`, err.message);
    }

    cascadeItems.push({ community, distKm, zoneInfo, message });

    // Log to DB
    await query(
      `INSERT INTO cascade_alerts (incident_id, community_id, distance_km, zone, alert_level, message_sent, sms_sent)
       VALUES ($1, $2, $3, $4, $5, $6, true)`,
      [incident.id, community.id, distKm.toFixed(2), zoneInfo.zone, zoneInfo.level, message]
    );
  }

  logger.info(`Cascade alerts sent for incident ${incident.reference_number}: ${cascadeItems.length} communities notified`);
  return cascadeItems;
}

module.exports = { runCascadeAlerts };
