const { query } = require('../config/database');
const { haversineKm, schoolSafetyZone } = require('../utils/geoUtils');
const { sendBulkSMS, sendWhatsApp } = require('./smsService');
const logger = require('../utils/logger');

function buildSchoolMessage(school, attackCommunity, distKm, zoneInfo, incident) {
  return [
    `🏫 SCHOOL SAFETY ALERT — ${zoneInfo.emoji} ${zoneInfo.zone} ZONE`,
    ``,
    `School: ${school.name}`,
    `Attack: ${(incident.incident_type || '').replace(/_/g, ' ').toUpperCase()}`,
    `Attack Location: ${attackCommunity.name}, ${attackCommunity.state}`,
    `Distance to your school: ${distKm.toFixed(1)} km`,
    ``,
    `⚡ REQUIRED ACTION: ${zoneInfo.action}`,
    ``,
    zoneInfo.zone !== 'GREEN' ? `Military escort: ${school.military_escort_contact || 'Contact nearest security unit'}` : '',
    `Ref: ${incident.reference_number} | Time: ${new Date(incident.incident_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}`,
    ``,
    `Update school status on Rural Security Dashboard immediately.`,
  ].filter((l) => l !== '').join('\n');
}

function buildParentMessage(school, zoneInfo, distKm) {
  if (zoneInfo.zone === 'GREEN') return null; // No parent alert for green
  return `SCHOOL SAFETY NOTICE: ${school.name} is under safety protocol (${zoneInfo.zone} zone, threat ${distKm.toFixed(0)}km away). YOUR CHILD IS SAFE. Do NOT come to school until All Clear is given. Monitor this number for updates.`;
}

async function triggerSchoolAlerts(incident) {
  const commResult = await query('SELECT * FROM communities WHERE id = $1', [incident.community_id]);
  const attackCommunity = commResult.rows[0];
  if (!attackCommunity) return;

  const refLat = parseFloat(incident.latitude) || parseFloat(attackCommunity.latitude);
  const refLon = parseFloat(incident.longitude) || parseFloat(attackCommunity.longitude);

  const schoolsResult = await query('SELECT * FROM schools WHERE is_active = true');
  const alerts = [];

  for (const school of schoolsResult.rows) {
    const distKm = haversineKm(refLat, refLon, parseFloat(school.latitude), parseFloat(school.longitude));
    if (distKm > 80) continue; // Outside any alert zone

    const zoneInfo = schoolSafetyZone(distKm);
    const message = buildSchoolMessage(school, attackCommunity, distKm, zoneInfo, incident);
    const parentMsg = buildParentMessage(school, zoneInfo, distKm);

    const phones = [school.principal_phone, school.vice_principal_phone].filter(Boolean);
    let smsSent = false;
    try {
      await sendBulkSMS(phones, message);
      smsSent = true;
      if (school.safety_officer_phone) {
        await sendWhatsApp(school.safety_officer_phone, message).catch(() => {});
      }
    } catch (err) {
      logger.warn(`School alert failed for ${school.name}:`, err.message);
    }

    // Parent broadcast for amber/red/evacuation zones
    let parentSmsSent = false;
    if (parentMsg && school.parent_broadcast_list?.length > 0) {
      try {
        await sendBulkSMS(school.parent_broadcast_list, parentMsg);
        parentSmsSent = true;
      } catch (err) {
        logger.warn(`Parent broadcast failed for ${school.name}:`, err.message);
      }
    }

    await query(
      `INSERT INTO school_alerts (incident_id, school_id, distance_km, safety_zone, recommended_action, sms_sent, whatsapp_sent, parent_sms_sent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [incident.id, school.id, distKm.toFixed(2), zoneInfo.zone, zoneInfo.action, smsSent, !!school.safety_officer_phone, parentSmsSent]
    );

    alerts.push({ school: school.name, distKm, zone: zoneInfo.zone });
  }

  logger.info(`School alerts sent for ${incident.reference_number}: ${alerts.length} schools notified`);
  return alerts;
}

module.exports = { triggerSchoolAlerts };
