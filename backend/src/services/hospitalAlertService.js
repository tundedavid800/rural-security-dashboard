const { query } = require('../config/database');
const { haversineKm, estimatedArrivalMinutes } = require('../utils/geoUtils');
const { sendBulkSMS, sendWhatsApp } = require('./smsService');
const logger = require('../utils/logger');

const INJURY_MAP = {
  armed_attack: ['Gunshot wounds', 'Blast injuries', 'Trauma'],
  village_raid: ['Gunshot wounds', 'Burns', 'Trauma', 'Lacerations'],
  ambush: ['Gunshot wounds', 'Blast injuries', 'Trauma'],
  banditry: ['Blunt trauma', 'Gunshot wounds', 'Lacerations'],
  kidnapping: ['Physical trauma', 'Psychological trauma'],
  cattle_rustling: ['Blunt trauma', 'Lacerations'],
  ied_found: ['Potential blast injuries — IED reported'],
  default: ['Trauma', 'Unspecified injuries'],
};

function buildHospitalMessage(hospital, incident, attackCommunity, distKm, arrivalMin, injuryTypes) {
  return [
    `🏥 MEDICAL EMERGENCY ALERT — RURAL SECURITY SYSTEM`,
    `ACTIVATE EMERGENCY PROTOCOLS IMMEDIATELY`,
    ``,
    `Attack Type: ${(incident.incident_type || '').replace(/_/g, ' ').toUpperCase()}`,
    `Location: ${attackCommunity.name}, ${attackCommunity.lga} LGA, ${attackCommunity.state}`,
    `GPS: ${parseFloat(attackCommunity.latitude).toFixed(6)}, ${parseFloat(attackCommunity.longitude).toFixed(6)}`,
    ``,
    `Distance from your facility: ${distKm.toFixed(1)} km`,
    `Estimated casualty arrival: ~${arrivalMin} minutes`,
    ``,
    `Reported casualties: ${incident.casualties_reported || 'Unknown'}`,
    `Expected injury types: ${injuryTypes.join(', ')}`,
    `Mass casualty event: ${(incident.casualties_reported || 0) >= 10 ? 'YES — ACTIVATE MCI PROTOCOL' : 'No'}`,
    ``,
    `Incident Commander contact: ${attackCommunity.security_contact_phone || 'See dashboard'}`,
    `Ref: ${incident.reference_number}`,
    ``,
    `Update casualties received via Rural Security Dashboard.`,
  ].join('\n');
}

async function triggerHospitalAlerts(incident) {
  const commResult = await query('SELECT * FROM communities WHERE id = $1', [incident.community_id]);
  const attackCommunity = commResult.rows[0];
  if (!attackCommunity) return;

  const refLat = parseFloat(incident.latitude) || parseFloat(attackCommunity.latitude);
  const refLon = parseFloat(incident.longitude) || parseFloat(attackCommunity.longitude);

  const hospitalsResult = await query('SELECT * FROM hospitals WHERE is_active = true');
  const injuryTypes = INJURY_MAP[incident.incident_type] || INJURY_MAP.default;
  const isMassCasualty = (incident.casualties_reported || 0) >= 10;

  // Sort hospitals by distance, take nearest 3
  const ranked = hospitalsResult.rows
    .map((h) => ({
      ...h,
      distKm: haversineKm(refLat, refLon, parseFloat(h.latitude), parseFloat(h.longitude)),
    }))
    .filter((h) => h.distKm <= 100)
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, 3);

  for (const hospital of ranked) {
    const arrivalMin = estimatedArrivalMinutes(hospital.distKm);
    const message = buildHospitalMessage(hospital, incident, attackCommunity, hospital.distKm, arrivalMin, injuryTypes);

    try {
      await sendBulkSMS([hospital.emergency_phone], message);
      if (hospital.emergency_whatsapp) {
        await sendWhatsApp(hospital.emergency_whatsapp, message);
      }
    } catch (err) {
      logger.warn(`Hospital alert failed for ${hospital.name}:`, err.message);
    }

    await query(
      `INSERT INTO hospital_alerts (incident_id, hospital_id, distance_km, estimated_arrival_minutes, injury_types, estimated_casualties, sms_sent, whatsapp_sent)
       VALUES ($1, $2, $3, $4, $5, $6, true, $7)`,
      [incident.id, hospital.id, hospital.distKm.toFixed(2), arrivalMin, injuryTypes, incident.casualties_reported || 0, !!hospital.emergency_whatsapp]
    );
  }

  // Mass casualty: notify Federal Ministry of Health
  if (isMassCasualty) {
    const fmohResult = await query(
      `SELECT phone, whatsapp_number FROM alert_recipients WHERE organization ILIKE '%Federal Ministry of Health%' AND is_active = true LIMIT 1`
    );
    if (fmohResult.rows.length > 0) {
      const r = fmohResult.rows[0];
      const massMsg = `🆘 MASS CASUALTY EVENT — ${incident.casualties_reported}+ casualties\n${attackCommunity.name}, ${attackCommunity.state}\nRef: ${incident.reference_number}\nRequest air evacuation support. Contact ops immediately.`;
      await sendBulkSMS([r.phone], massMsg).catch((e) => logger.warn('FMoH SMS failed:', e.message));
    }
  }

  logger.info(`Hospital alerts sent for ${incident.reference_number}: ${ranked.length} hospitals notified${isMassCasualty ? ' (MASS CASUALTY)' : ''}`);
  return ranked.map((h) => ({ id: h.id, name: h.name, distKm: h.distKm }));
}

module.exports = { triggerHospitalAlerts };
