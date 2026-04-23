/**
 * Haversine formula — distance between two GPS coordinates in kilometres
 */
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg) { return (deg * Math.PI) / 180; }

/**
 * Bearing from point1 → point2 in degrees (0=North, 90=East)
 */
function bearingDeg(lat1, lon1, lat2, lon2) {
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Move from a lat/lon by distanceKm at bearingDeg → new [lat, lon]
 */
function destinationPoint(lat, lon, distKm, bearing) {
  const R = 6371;
  const d = distKm / R;
  const b = toRad(bearing);
  const lat1 = toRad(lat);
  const lon1 = toRad(lon);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(b) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
    );
  return [lat2 * (180 / Math.PI), lon2 * (180 / Math.PI)];
}

/**
 * Classify cascade zone by distance
 */
function cascadeZone(distKm) {
  if (distKm <= 15) return { zone: 'immediate', level: 3, label: 'IMMEDIATE (0-15km)' };
  if (distKm <= 40) return { zone: 'warning', level: 2, label: 'WARNING (15-40km)' };
  if (distKm <= 80) return { zone: 'awareness', level: 1, label: 'AWARENESS (40-80km)' };
  return null;
}

/**
 * Parse approach direction string → bearing degrees (for escape route reversal)
 */
function approachToBearing(approachDir) {
  if (!approachDir) return 0;
  const d = approachDir.toLowerCase();
  if (d.includes('north-east') || d.includes('northeast')) return 45;
  if (d.includes('north-west') || d.includes('northwest')) return 315;
  if (d.includes('south-east') || d.includes('southeast')) return 135;
  if (d.includes('south-west') || d.includes('southwest')) return 225;
  if (d.includes('north')) return 0;
  if (d.includes('south')) return 180;
  if (d.includes('east')) return 90;
  if (d.includes('west')) return 270;
  if (d.includes('forest') || d.includes('bush')) return 315; // default NW for forest
  if (d.includes('border')) return 90; // eastern border
  return 0;
}

/**
 * Speed assumptions by vehicle type (km/h)
 */
function vehicleSpeed(vehicleTypes = []) {
  if (!vehicleTypes || vehicleTypes.length === 0) return 30;
  const vt = vehicleTypes.join(' ').toLowerCase();
  if (vt.includes('horse')) return 20;
  if (vt.includes('foot') || vt.includes('walking')) return 8;
  if (vt.includes('motorcycle')) return 50;
  if (vt.includes('armoured')) return 60;
  if (vt.includes('truck') || vt.includes('hilux') || vt.includes('pickup')) return 70;
  return 40;
}

/**
 * Generate predicted fleeing routes from an incident
 * Returns { primaryRoute, secondaryRoute, tertiaryRoute, interceptionPoints }
 * All routes are arrays of [lat, lon] coordinate pairs
 */
function generateFleeingRoutes(incident) {
  const lat = parseFloat(incident.latitude) || parseFloat(incident.comm_lat) || 10.5;
  const lon = parseFloat(incident.longitude) || parseFloat(incident.comm_lon) || 8.5;

  const approachBearing = approachToBearing(incident.approach_direction);
  // Escape bearing = roughly opposite of approach (with ±30° variation)
  const primaryEscapeBearing = (approachBearing + 180) % 360;
  const secondaryEscapeBearing = (approachBearing + 150) % 360;
  const tertiaryEscapeBearing = (approachBearing + 210) % 360;

  const speed = vehicleSpeed(incident.vehicle_types || []);

  function buildRoute(bearing, waypoints = [15, 30, 50]) {
    return waypoints.map((dist, i) => {
      const jitter = (Math.random() - 0.5) * 0.05; // slight randomization for realism
      const pt = destinationPoint(lat, lon, dist, bearing + jitter * 10);
      return { lat: parseFloat(pt[0].toFixed(6)), lon: parseFloat(pt[1].toFixed(6)), dist_km: dist };
    });
  }

  const primaryRoute = [{ lat, lon, dist_km: 0, label: 'Attack Location' }, ...buildRoute(primaryEscapeBearing)];
  const secondaryRoute = [{ lat, lon, dist_km: 0, label: 'Attack Location' }, ...buildRoute(secondaryEscapeBearing, [12, 25, 45])];
  const tertiaryRoute = [{ lat, lon, dist_km: 0, label: 'Attack Location' }, ...buildRoute(tertiaryEscapeBearing, [10, 22, 38])];

  // Interception points at 15km, 30km along primary route
  const interceptionPoints = [
    {
      ...destinationPoint(lat, lon, 15, primaryEscapeBearing).reduce((o, v, i) => ({ ...o, [i === 0 ? 'lat' : 'lon']: parseFloat(v.toFixed(6)) }), {}),
      label: 'Interception Point Alpha',
      dist_km: 15,
      eta_minutes: Math.round((15 / speed) * 60),
      route: 'Primary',
      priority: 'HIGH',
    },
    {
      ...destinationPoint(lat, lon, 30, primaryEscapeBearing).reduce((o, v, i) => ({ ...o, [i === 0 ? 'lat' : 'lon']: parseFloat(v.toFixed(6)) }), {}),
      label: 'Interception Point Bravo',
      dist_km: 30,
      eta_minutes: Math.round((30 / speed) * 60),
      route: 'Primary',
      priority: 'MEDIUM',
    },
    {
      ...destinationPoint(lat, lon, 18, secondaryEscapeBearing).reduce((o, v, i) => ({ ...o, [i === 0 ? 'lat' : 'lon']: parseFloat(v.toFixed(6)) }), {}),
      label: 'Interception Point Charlie',
      dist_km: 18,
      eta_minutes: Math.round((18 / speed) * 60),
      route: 'Secondary',
      priority: 'MEDIUM',
    },
  ];

  return {
    primaryRoute,
    secondaryRoute,
    tertiaryRoute,
    interceptionPoints,
    estimatedSpeedKmh: speed,
    analysisBasis: `Direction of approach: ${incident.approach_direction || 'Unknown'}. Vehicle: ${(incident.vehicle_types || []).join(', ') || 'Unknown'}. Escape bearing: ~${Math.round(primaryEscapeBearing)}°.`,
  };
}

/**
 * School safety zone from distance
 */
function schoolSafetyZone(distKm) {
  if (distKm < 5) return { zone: 'EVACUATION', color: '#7f1d1d', emoji: '🚨', action: 'EVACUATE IMMEDIATELY — Use pre-planned route. Military escort required.' };
  if (distKm < 10) return { zone: 'RED', color: '#dc2626', emoji: '🔴', action: 'IMMEDIATE LOCKDOWN — Lock all gates. Move students to safe room. Do not use phones near windows. Contact military escort.' };
  if (distKm < 30) return { zone: 'AMBER', color: '#ca8a04', emoji: '⚠️', action: 'LOCK GATES — Keep students indoors. Alert parents via SMS. Await further instructions. Stay off school grounds.' };
  return { zone: 'GREEN', color: '#16a34a', emoji: '✅', action: 'CONTINUE NORMAL ACTIVITIES — Increase awareness. Monitor updates. Ensure gates are locked.' };
}

/**
 * Estimated casualty arrival time to hospital
 */
function estimatedArrivalMinutes(distKm) {
  // Rural roads: assume ~40 km/h average speed with delays
  return Math.round((distKm / 40) * 60 + 15); // +15 min for loading/admin
}

module.exports = {
  haversineKm,
  bearingDeg,
  destinationPoint,
  cascadeZone,
  approachToBearing,
  vehicleSpeed,
  generateFleeingRoutes,
  schoolSafetyZone,
  estimatedArrivalMinutes,
};
