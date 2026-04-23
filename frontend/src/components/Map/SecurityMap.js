import React, { useEffect, useRef, useState } from 'react';
import {
  MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, LayersControl, useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { useDashboard } from '../../context/DashboardContext';
import { getThreatConfig, formatTimeAgo, formatPopulation } from '../../utils/helpers';
import { INCIDENT_TYPES, CLASSIFIED_ROLES } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import CascadeRings from '../Cascade/CascadeRings';
import { RouteMapOverlays } from '../RouteIntel/FleeingRoutePanel';
import { generateFleeingRoutes } from '../../utils/geoUtils';

// Fix Leaflet marker icon default
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function createMarkerIcon(status, isActive = false) {
  const colors = { green: '#16a34a', yellow: '#ca8a04', red: '#dc2626' };
  const color = colors[status] || colors.green;
  const size = isActive ? 38 : 32;

  return L.divIcon({
    className: '',
    iconSize: [size, size + 10],
    iconAnchor: [size / 2, size + 10],
    popupAnchor: [0, -(size + 10)],
    html: `
      <div style="position:relative;width:${size}px;height:${size + 10}px;">
        ${isActive ? `
          <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-60%);
            width:${size + 12}px;height:${size + 12}px;border-radius:50%;
            background:${color}33;animation:pulse 1.5s ease-in-out infinite;"></div>
        ` : ''}
        <svg width="${size}" height="${size + 10}" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 2C9.4 2 4 7.4 4 14c0 9 12 26 12 26s12-17 12-26C28 7.4 22.6 2 16 2z"
            fill="${color}" stroke="white" stroke-width="2.5"/>
          <circle cx="16" cy="14" r="6" fill="white" opacity="0.95"/>
          ${status === 'red' ? `<text x="16" y="18" text-anchor="middle" fill="${color}" font-size="8" font-weight="bold">!</text>` : ''}
          ${status === 'yellow' ? `<text x="16" y="18" text-anchor="middle" fill="${color}" font-size="8">⚠</text>` : ''}
          ${status === 'green' ? `<text x="16" y="18" text-anchor="middle" fill="${color}" font-size="8">✓</text>` : ''}
        </svg>
      </div>
    `,
  });
}

function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 10, { animate: true });
  }, [center, map]);
  return null;
}

export default function SecurityMap() {
  const {
    communities, incidents, threatRoutes, selectedCommunity, setSelectedCommunity,
    hospitals, schools, cascadeData, activeIncidentForRoutes,
  } = useDashboard();
  const { user } = useAuth();
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [showCascadeRings, setShowCascadeRings] = useState(true);
  const [showHospitals, setShowHospitals] = useState(false);
  const [showSchools, setShowSchools] = useState(false);
  const [showEscapeRoutes, setShowEscapeRoutes] = useState(false);
  const mapCenter = [10.5, 8.5];

  const statusColors = { green: '#16a34a', yellow: '#ca8a04', red: '#dc2626' };
  const ongoingIncidents = incidents.filter((i) => i.is_ongoing);
  const isClassified = CLASSIFIED_ROLES.includes(user?.role);

  const escapeRouteData = (showEscapeRoutes && isClassified && activeIncidentForRoutes)
    ? generateFleeingRoutes(activeIncidentForRoutes)
    : null;

  const cascadeAttack = cascadeData?.attackIncident;
  const cascadeLat = cascadeAttack ? (parseFloat(cascadeAttack.latitude) || parseFloat(cascadeData?.attackCommunity?.latitude)) : null;
  const cascadeLon = cascadeAttack ? (parseFloat(cascadeAttack.longitude) || parseFloat(cascadeData?.attackCommunity?.longitude)) : null;

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden">
      {/* Map Controls */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-2">
        <MapControlButton active={showRoutes} onClick={() => setShowRoutes((v) => !v)} label="Threat Routes" icon="🔴" />
        <MapControlButton active={showIncidents} onClick={() => setShowIncidents((v) => !v)} label="Incidents" icon="📍" />
        <MapControlButton active={showCascadeRings} onClick={() => setShowCascadeRings((v) => !v)} label="Cascade Rings" icon="🔄" />
        <MapControlButton active={showHospitals} onClick={() => setShowHospitals((v) => !v)} label="Hospitals" icon="🏥" />
        <MapControlButton active={showSchools} onClick={() => setShowSchools((v) => !v)} label="Schools" icon="🏫" />
        {isClassified && (
          <MapControlButton
            active={showEscapeRoutes}
            onClick={() => setShowEscapeRoutes((v) => !v)}
            label="Escape Routes"
            icon="🗺️"
            classified
          />
        )}
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[1000] card p-3 text-xs space-y-1.5">
        <div className="text-dashboard-muted font-semibold uppercase text-xs mb-2">Map Legend</div>
        {[
          { color: '#16a34a', label: 'Safe — No Active Threat' },
          { color: '#ca8a04', label: 'Alert — Monitor Closely' },
          { color: '#dc2626', label: 'Active Threat — Response Required' },
        ].map(({ color, label }) => (
          <div key={color} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
            <span className="text-dashboard-muted">{label}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 pt-1 border-t border-dashboard-border">
          <div className="w-6 h-0.5 border-t-2 border-dashed border-red-500" />
          <span className="text-dashboard-muted">Attack Route</span>
        </div>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={7}
        className="w-full h-full"
        zoomControl={true}
      >
        {selectedCommunity && (
          <MapRecenter center={[selectedCommunity.latitude, selectedCommunity.longitude]} />
        )}

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles"
        />

        {/* Community Markers */}
        {communities.map((community) => (
          <Marker
            key={community.id}
            position={[community.latitude, community.longitude]}
            icon={createMarkerIcon(community.threat_status, community.threat_status === 'red')}
            eventHandlers={{ click: () => setSelectedCommunity(community) }}
          >
            <Popup className="security-popup" maxWidth={300}>
              <CommunityPopup community={community} />
            </Popup>
          </Marker>
        ))}

        {/* Threat Route Overlays */}
        {showRoutes && threatRoutes.map((route) => (
          <React.Fragment key={route.id}>
            <Polyline
              positions={route.coordinates}
              pathOptions={{
                color: route.color || '#ef4444',
                weight: 3,
                opacity: 0.8,
                dashArray: '10, 8',
              }}
            />
            {/* Arrow head at end of route */}
            {route.coordinates.length > 1 && (
              <CircleMarker
                center={route.coordinates[route.coordinates.length - 1]}
                radius={6}
                pathOptions={{ color: route.color || '#ef4444', fillColor: route.color || '#ef4444', fillOpacity: 1 }}
              >
                <Popup>
                  <div className="text-sm">
                    <div className="font-bold text-red-400 mb-1">⚠️ Attack Approach</div>
                    <div>Community: {route.community_name}</div>
                  </div>
                </Popup>
              </CircleMarker>
            )}
          </React.Fragment>
        ))}

        {/* Active Incident Markers */}
        {showIncidents && ongoingIncidents.map((incident) => (
          incident.latitude && incident.longitude && (
            <CircleMarker
              key={incident.id}
              center={[incident.latitude, incident.longitude]}
              radius={12}
              pathOptions={{
                color: '#ef4444',
                fillColor: '#ef4444',
                fillOpacity: 0.3,
                weight: 2,
              }}
            >
              <Popup>
                <div className="text-sm">
                  <div className="font-bold text-red-400 mb-1">🔴 ACTIVE INCIDENT</div>
                  <div className="font-medium">{INCIDENT_TYPES[incident.incident_type]}</div>
                  <div className="text-dashboard-muted text-xs">{incident.community_name}</div>
                  <div className="text-dashboard-muted text-xs mt-1">{formatTimeAgo(incident.incident_at)}</div>
                  {incident.approach_direction && (
                    <div className="text-xs mt-1">📍 {incident.approach_direction}</div>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          )
        ))}

        {/* Heatmap circles for incident density */}
        {showHeatmap && communities.map((c) => (
          c.total_incidents > 0 && (
            <CircleMarker
              key={`heat-${c.id}`}
              center={[c.latitude, c.longitude]}
              radius={Math.min(40, c.total_incidents * 2 + 10)}
              pathOptions={{ color: 'transparent', fillColor: statusColors[c.threat_status], fillOpacity: 0.15 }}
            />
          )
        ))}

        {/* Upgrade 8 — Cascade alert rings */}
        <CascadeRings attackLat={cascadeLat} attackLon={cascadeLon} visible={showCascadeRings && !!cascadeLat} />

        {/* Upgrade 5B — Classified escape route overlays */}
        {showEscapeRoutes && isClassified && escapeRouteData && (
          <RouteMapOverlays routeData={escapeRouteData} incident={activeIncidentForRoutes} />
        )}

        {/* Upgrade 6 — Hospital markers */}
        {showHospitals && hospitals?.map((h) => (
          <CircleMarker
            key={`hosp-${h.id}`}
            center={[h.latitude, h.longitude]}
            radius={7}
            pathOptions={{ color: '#ec4899', fillColor: '#ec4899', fillOpacity: 0.9, weight: 2 }}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-bold text-pink-400 mb-1">🏥 {h.name}</div>
                <div className="text-xs text-dashboard-muted">{h.type}</div>
                <div className="text-xs mt-1">{h.lga}, {h.state}</div>
                <div className="text-xs mt-1">📞 {h.emergency_phone}</div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  {h.has_surgery && <span className="text-xs bg-green-900/40 text-green-400 px-1.5 py-0.5 rounded">Surgery</span>}
                  {h.has_blood_bank && <span className="text-xs bg-red-900/40 text-red-400 px-1.5 py-0.5 rounded">Blood Bank</span>}
                  {h.has_icu && <span className="text-xs bg-blue-900/40 text-blue-400 px-1.5 py-0.5 rounded">ICU</span>}
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {/* Upgrade 7 — School markers */}
        {showSchools && schools?.map((s) => (
          <CircleMarker
            key={`sch-${s.id}`}
            center={[s.latitude, s.longitude]}
            radius={6}
            pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.85, weight: 1.5 }}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-bold text-yellow-400 mb-1">🏫 {s.name}</div>
                <div className="text-xs text-dashboard-muted">{s.type}</div>
                <div className="text-xs mt-1">{s.lga}, {s.state}</div>
                <div className="text-xs mt-1">👥 {s.student_population?.toLocaleString()} students</div>
                <div className="text-xs">🔐 Safe room: {s.has_designated_safe_room ? '✅' : '❌'}</div>
                <div className="text-xs">📞 Principal: {s.principal_phone}</div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: translate(-50%,-60%) scale(1); opacity: 0.6; }
          50% { transform: translate(-50%,-60%) scale(1.3); opacity: 0.2; }
        }
      `}</style>
    </div>
  );
}

function CommunityPopup({ community }) {
  const cfg = getThreatConfig(community.threat_status);
  return (
    <div className="min-w-48">
      <div className="flex items-center justify-between mb-2">
        <div className="font-bold text-white text-base">{community.name}</div>
        <span className="threat-badge text-xs px-2 py-0.5 rounded-full font-bold"
          style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}33` }}>
          {cfg.label}
        </span>
      </div>
      <div className="text-dashboard-muted text-xs space-y-1">
        <div>📍 {community.lga} LGA, {community.state}</div>
        <div>👥 Population: {formatPopulation(community.population)}</div>
        <div>⚠️ Total incidents: {community.total_incidents || 0}</div>
        <div>📅 Last incident: {community.last_incident_at ? formatTimeAgo(community.last_incident_at) : 'None recorded'}</div>
        <div className="pt-1 border-t border-dashboard-border">
          <div className="font-medium text-white">Security Contact:</div>
          <div>{community.security_contact_name}</div>
          <div>{community.security_contact_phone}</div>
        </div>
      </div>
    </div>
  );
}

function MapControlButton({ active, onClick, label, icon, classified }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
        classified
          ? active
            ? 'bg-red-700/80 text-white border-red-500'
            : 'bg-dashboard-panel/90 text-red-400/70 border-red-500/30 hover:text-red-300'
          : active
            ? 'bg-blue-600/80 text-white border-blue-500'
            : 'bg-dashboard-panel/90 text-dashboard-muted border-dashboard-border hover:text-white'
      }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
      {classified && <span className="text-xs opacity-60">🔒</span>}
    </button>
  );
}
