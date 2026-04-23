export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg) { return (deg * Math.PI) / 180; }

function destinationPoint(lat, lon, distKm, bearing) {
  const R = 6371;
  const d = distKm / R;
  const b = toRad(bearing);
  const lat1 = toRad(lat);
  const lon1 = toRad(lon);
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b));
  const lon2 = lon1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return [parseFloat((lat2 * 180 / Math.PI).toFixed(6)), parseFloat((lon2 * 180 / Math.PI).toFixed(6))];
}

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
  if (d.includes('forest') || d.includes('bush')) return 315;
  if (d.includes('border')) return 90;
  return 0;
}

function vehicleSpeed(vehicleTypes = []) {
  if (!vehicleTypes || vehicleTypes.length === 0) return 30;
  const vt = vehicleTypes.join(' ').toLowerCase();
  if (vt.includes('horse')) return 20;
  if (vt.includes('foot')) return 8;
  if (vt.includes('motorcycle')) return 50;
  if (vt.includes('truck') || vt.includes('hilux') || vt.includes('pickup')) return 70;
  return 40;
}

export function generateFleeingRoutes(incident) {
  const lat = parseFloat(incident.latitude) || 10.5;
  const lon = parseFloat(incident.longitude) || 8.5;
  const approachBearing = approachToBearing(incident.approach_direction);
  const primaryBearing = (approachBearing + 180) % 360;
  const secondaryBearing = (approachBearing + 150) % 360;
  const tertiaryBearing = (approachBearing + 210) % 360;
  const speed = vehicleSpeed(incident.vehicle_types || []);

  function buildRoute(bearing, dists = [15, 30, 50]) {
    return [{ lat, lon, label: 'Attack Location' }, ...dists.map((dist) => {
      const pt = destinationPoint(lat, lon, dist, bearing);
      return { lat: pt[0], lon: pt[1], dist_km: dist };
    })];
  }

  const primaryRoute = buildRoute(primaryBearing);
  const secondaryRoute = buildRoute(secondaryBearing, [12, 25, 45]);
  const tertiaryRoute = buildRoute(tertiaryBearing, [10, 22, 38]);

  const interceptionPoints = [
    { ...makePoint(destinationPoint(lat, lon, 15, primaryBearing)), label: 'Interception Point Alpha', dist_km: 15, eta_minutes: Math.round((15 / speed) * 60), route: 'Primary', priority: 'HIGH' },
    { ...makePoint(destinationPoint(lat, lon, 30, primaryBearing)), label: 'Interception Point Bravo', dist_km: 30, eta_minutes: Math.round((30 / speed) * 60), route: 'Primary', priority: 'MEDIUM' },
    { ...makePoint(destinationPoint(lat, lon, 18, secondaryBearing)), label: 'Interception Point Charlie', dist_km: 18, eta_minutes: Math.round((18 / speed) * 60), route: 'Secondary', priority: 'MEDIUM' },
  ];

  return { primaryRoute, secondaryRoute, tertiaryRoute, interceptionPoints, estimatedSpeedKmh: speed };
}

function makePoint([lat, lon]) { return { lat, lon }; }

export function cascadeZone(distKm) {
  if (distKm <= 15) return { zone: 'immediate', level: 3, label: 'IMMEDIATE', color: '#dc2626', ringColor: '#ef4444' };
  if (distKm <= 40) return { zone: 'warning', level: 2, label: 'WARNING', color: '#f97316', ringColor: '#fb923c' };
  if (distKm <= 80) return { zone: 'awareness', level: 1, label: 'AWARENESS', color: '#ca8a04', ringColor: '#fbbf24' };
  return null;
}

export function schoolSafetyZone(distKm) {
  if (distKm < 5) return { zone: 'EVACUATION', color: '#7f1d1d', bg: 'bg-red-950', badge: 'bg-red-900 text-red-200', emoji: '🚨', action: 'EVACUATE IMMEDIATELY — Military escort required.' };
  if (distKm < 10) return { zone: 'RED', color: '#dc2626', bg: 'bg-red-900/40', badge: 'bg-red-800 text-red-100', emoji: '🔴', action: 'IMMEDIATE LOCKDOWN — Lock all gates. Move students to safe room. Contact military.' };
  if (distKm < 30) return { zone: 'AMBER', color: '#ca8a04', bg: 'bg-yellow-900/30', badge: 'bg-yellow-800 text-yellow-100', emoji: '⚠️', action: 'LOCK GATES — Keep students inside. Alert parents. Await instructions.' };
  return { zone: 'GREEN', color: '#16a34a', bg: 'bg-green-900/20', badge: 'bg-green-900 text-green-200', emoji: '✅', action: 'Normal activities. Increase awareness. Monitor updates.' };
}

export function getHospitalsNearby(hospitals, lat, lon, maxKm = 100) {
  return hospitals
    .map((h) => ({ ...h, distance_km: parseFloat(haversineKm(lat, lon, h.latitude, h.longitude).toFixed(1)) }))
    .filter((h) => h.distance_km <= maxKm)
    .sort((a, b) => a.distance_km - b.distance_km);
}

export function getSchoolsNearby(schools, lat, lon, maxKm = 80) {
  return schools
    .map((s) => ({ ...s, distance_km: parseFloat(haversineKm(lat, lon, s.latitude, s.longitude).toFixed(1)), safety_zone: schoolSafetyZone(haversineKm(lat, lon, s.latitude, s.longitude)) }))
    .filter((s) => s.distance_km <= maxKm)
    .sort((a, b) => a.distance_km - b.distance_km);
}

export function getCommunitiesInCascade(communities, attackLat, attackLon) {
  return communities
    .map((c) => {
      const dist = haversineKm(attackLat, attackLon, c.latitude, c.longitude);
      const zone = cascadeZone(dist);
      return zone ? { ...c, distance_km: parseFloat(dist.toFixed(1)), cascade: zone } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.distance_km - b.distance_km);
}
