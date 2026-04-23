import React, { useState } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { SAMPLE_HOSPITALS } from '../../data/sampleHospitals';
import { formatNigeriaTime, formatTimeAgo } from '../../utils/helpers';
import { haversineKm } from '../../utils/geoUtils';
import { INCIDENT_TYPES } from '../../utils/constants';

// Upgrade 5A — Public coordinate broadcast panel visible to ALL authorized users
export default function CoordinateBroadcast({ incident }) {
  const { communities } = useDashboard();
  const [copied, setCopied] = useState(false);

  if (!incident) return null;

  const attackCommunity = communities.find((c) => c.id === incident.community_id);
  const lat = incident.latitude || attackCommunity?.latitude;
  const lon = incident.longitude || attackCommunity?.longitude;

  // Distance from attack to nearby communities (top 5 closest)
  const nearbyComms = communities
    .filter((c) => c.id !== incident.community_id && lat && lon)
    .map((c) => ({
      ...c,
      distance_km: parseFloat(haversineKm(parseFloat(lat), parseFloat(lon), c.latitude, c.longitude).toFixed(1)),
    }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, 5);

  // Distance from attack to nearest hospitals
  const nearbyHospitals = SAMPLE_HOSPITALS
    .filter(() => lat && lon)
    .map((h) => ({
      ...h,
      distance_km: parseFloat(haversineKm(parseFloat(lat), parseFloat(lon), h.latitude, h.longitude).toFixed(1)),
    }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, 3);

  const coordString = lat && lon ? `${parseFloat(lat).toFixed(6)}°N, ${parseFloat(lon).toFixed(6)}°E` : 'Coordinates not captured';
  const googleMapsUrl = lat && lon ? `https://maps.google.com/?q=${lat},${lon}` : null;

  function copyCoords() {
    const text = [
      `ATTACK LOCATION — ${incident.reference_number}`,
      `Community: ${attackCommunity?.name || 'Unknown'}, ${attackCommunity?.lga} LGA, ${attackCommunity?.state} State`,
      `GPS: ${coordString}`,
      `Type: ${INCIDENT_TYPES[incident.incident_type] || incident.incident_type}`,
      `Time: ${formatNigeriaTime(incident.incident_at)}`,
      incident.approach_direction ? `Approach: ${incident.approach_direction}` : '',
    ].filter(Boolean).join('\n');
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  return (
    <div className="card border-blue-500/30 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-blue-900/20 border-b border-blue-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">📡</span>
          <div>
            <div className="font-bold text-white text-sm">Coordinate Broadcast</div>
            <div className="text-xs text-blue-300">Shared with all authorized users</div>
          </div>
        </div>
        <span className="text-xs bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded border border-blue-500/30 font-mono">
          {incident.reference_number}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* GPS Coordinates — Primary info */}
        <div className="bg-dashboard-dark rounded-xl p-4 border border-dashboard-border">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <div className="text-xs text-dashboard-muted uppercase font-semibold mb-1">Attack GPS Coordinates</div>
              <div className="font-mono text-lg font-bold text-white">
                {coordString}
              </div>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={copyCoords}
                className="text-xs bg-dashboard-panel border border-dashboard-border text-dashboard-muted hover:text-white px-2 py-1.5 rounded transition-colors"
              >
                {copied ? '✅ Copied' : '📋 Copy'}
              </button>
              {googleMapsUrl && (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs bg-blue-900/40 border border-blue-500/30 text-blue-300 hover:text-white px-2 py-1.5 rounded transition-colors"
                >
                  🗺️ Map
                </a>
              )}
            </div>
          </div>

          {/* Key details grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <CoordDetail label="Community" value={`${attackCommunity?.name || 'Unknown'}`} bold />
            <CoordDetail label="LGA" value={attackCommunity?.lga || 'Unknown'} />
            <CoordDetail label="State" value={attackCommunity?.state || 'Unknown'} />
            <CoordDetail label="Nearest Landmark" value={attackCommunity?.ward || `${attackCommunity?.name} town centre`} />
            <CoordDetail label="First Reported" value={formatNigeriaTime(incident.incident_at)} className="col-span-2" />
            {incident.approach_direction && (
              <CoordDetail label="Attack Direction" value={incident.approach_direction} className="col-span-2" />
            )}
          </div>
        </div>

        {/* Live Map Pin indicator */}
        <div className="flex items-center gap-3 bg-red-900/20 border border-red-500/20 rounded-lg p-3 text-sm">
          <span className="text-xl">📍</span>
          <div>
            <div className="text-white font-medium text-xs">Live map pin active</div>
            <div className="text-dashboard-muted text-xs">Exact attack location marked on all user maps</div>
          </div>
          <span className="ml-auto flex items-center gap-1 text-xs text-red-400">
            <span className="pulse-dot bg-red-500 text-red-500" /> LIVE
          </span>
        </div>

        {/* Distance to nearby communities */}
        {nearbyComms.length > 0 && (
          <div>
            <div className="text-xs text-dashboard-muted font-semibold uppercase mb-2">Distance to Nearby Communities</div>
            <div className="space-y-1.5">
              {nearbyComms.map((c) => {
                const distColor = c.distance_km <= 15 ? 'text-red-400' : c.distance_km <= 40 ? 'text-orange-400' : 'text-yellow-400';
                return (
                  <div key={c.id} className="flex items-center justify-between text-xs bg-dashboard-dark rounded-lg px-3 py-2">
                    <div>
                      <span className="text-white font-medium">{c.name}</span>
                      <span className="text-dashboard-muted ml-1">· {c.state}</span>
                    </div>
                    <span className={`font-bold ${distColor}`}>{c.distance_km} km</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Nearest hospitals */}
        {nearbyHospitals.length > 0 && (
          <div>
            <div className="text-xs text-dashboard-muted font-semibold uppercase mb-2">🏥 Nearest Medical Facilities</div>
            <div className="space-y-1.5">
              {nearbyHospitals.map((h) => (
                <div key={h.id} className="flex items-center justify-between text-xs bg-dashboard-dark rounded-lg px-3 py-2">
                  <div>
                    <span className="text-white font-medium">{h.name}</span>
                    <div className="text-dashboard-muted">{h.lga}, {h.state}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-blue-400 font-bold">{h.distance_km} km</div>
                    <div className="text-dashboard-muted">~{Math.round((h.distance_km / 40) * 60 + 15)} min</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CoordDetail({ label, value, bold, className = '' }) {
  return (
    <div className={className}>
      <div className="text-dashboard-muted">{label}</div>
      <div className={bold ? 'text-white font-bold' : 'text-white'}>{value}</div>
    </div>
  );
}
