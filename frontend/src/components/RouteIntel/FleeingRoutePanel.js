import React, { useState, useEffect } from 'react';
import { Polyline, CircleMarker, Popup } from 'react-leaflet';
import { useAuth } from '../../context/AuthContext';
import { useDashboard } from '../../context/DashboardContext';
import { CLASSIFIED_ROLES } from '../../utils/constants';
import { generateFleeingRoutes } from '../../utils/geoUtils';
import PinVerification from './PinVerification';
import { formatNigeriaTime } from '../../utils/helpers';

// Watermark overlay rendered over the entire panel
function RouteWatermark({ user, accessReason }) {
  const lines = [
    user?.full_name?.toUpperCase() || 'UNKNOWN USER',
    `ROLE: ${user?.role?.replace(/_/g, ' ').toUpperCase() || ''}`,
    `ACCESS: ${accessReason?.replace(/_/g, ' ').toUpperCase() || ''}`,
    formatNigeriaTime(new Date().toISOString()),
    'CLASSIFIED — DO NOT DISTRIBUTE',
  ];

  return (
    <div
      className="pointer-events-none select-none absolute inset-0 z-[900] overflow-hidden"
      aria-hidden="true"
    >
      {/* Diagonal repeat pattern */}
      {Array.from({ length: 8 }).map((_, row) =>
        Array.from({ length: 4 }).map((_, col) => (
          <div
            key={`${row}-${col}`}
            className="absolute text-red-400/15 font-bold text-xs whitespace-nowrap"
            style={{
              top: `${row * 14}%`,
              left: `${col * 28 - 10}%`,
              transform: 'rotate(-35deg)',
              lineHeight: '1.8',
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          >
            {lines.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        ))
      )}
      {/* Corner stamps */}
      <div className="absolute top-2 left-2 text-red-500/40 font-bold text-xs border border-red-500/20 px-2 py-0.5 rounded">
        CLASSIFIED
      </div>
      <div className="absolute bottom-2 right-2 text-red-500/40 font-bold text-xs border border-red-500/20 px-2 py-0.5 rounded">
        RESTRICTED — LEA ONLY
      </div>
    </div>
  );
}

// Map overlays — rendered inside the MapContainer
export function RouteMapOverlays({ routeData, incident }) {
  if (!routeData) return null;

  const { primaryRoute, secondaryRoute, tertiaryRoute, interceptionPoints } = routeData;

  const toLatLon = (arr) => arr.map((p) => [p.lat, p.lon]);

  return (
    <>
      {/* Primary escape route — RED dashed */}
      <Polyline
        positions={toLatLon(primaryRoute)}
        pathOptions={{ color: '#ef4444', weight: 4, opacity: 0.9, dashArray: '12,6' }}
      />
      {/* Secondary — ORANGE */}
      <Polyline
        positions={toLatLon(secondaryRoute)}
        pathOptions={{ color: '#f97316', weight: 3, opacity: 0.8, dashArray: '10,8' }}
      />
      {/* Tertiary — YELLOW */}
      <Polyline
        positions={toLatLon(tertiaryRoute)}
        pathOptions={{ color: '#eab308', weight: 2.5, opacity: 0.7, dashArray: '8,10' }}
      />
      {/* Interception points — BLUE */}
      {interceptionPoints?.map((pt, i) => (
        <CircleMarker
          key={i}
          center={[pt.lat, pt.lon]}
          radius={10}
          pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.9, weight: 2 }}
        >
          <Popup>
            <div className="text-sm">
              <div className="font-bold text-blue-400 mb-1">🚔 {pt.label}</div>
              <div>Route: <span className="font-medium">{pt.route}</span></div>
              <div>Distance: <span className="font-medium">{pt.dist_km} km from attack</span></div>
              <div>ETA of suspects: <span className="font-bold text-red-400">~{pt.eta_minutes} min</span></div>
              <div>Priority: <span className={pt.priority === 'HIGH' ? 'text-red-400 font-bold' : 'text-yellow-400'}>{pt.priority}</span></div>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </>
  );
}

// Side panel — rendered in the dashboard sidebar
export default function FleeingRoutePanel({ incident }) {
  const { user } = useAuth();
  const isClassified = CLASSIFIED_ROLES.includes(user?.role);

  const [pinVerified, setPinVerified] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [accessReason, setAccessReason] = useState('');
  const [routeData, setRouteData] = useState(null);

  useEffect(() => {
    if (pinVerified && incident) {
      setRouteData(generateFleeingRoutes(incident));
    }
  }, [pinVerified, incident]);

  if (!isClassified) return null;

  if (!incident) {
    return (
      <div className="card p-4 border-red-500/20">
        <div className="flex items-center gap-2 mb-2">
          <span>🔒</span>
          <h3 className="font-bold text-white text-sm">Route Intelligence</h3>
          <span className="text-xs bg-red-900/50 text-red-300 px-1.5 py-0.5 rounded">CLASSIFIED</span>
        </div>
        <p className="text-xs text-dashboard-muted">Select a high-threat incident to view predicted escape routes.</p>
      </div>
    );
  }

  return (
    <>
      {showPinModal && (
        <PinVerification
          onVerified={(reason) => { setPinVerified(true); setAccessReason(reason); setShowPinModal(false); }}
          onCancel={() => setShowPinModal(false)}
        />
      )}

      <div className="card border-red-500/30 relative overflow-hidden">
        {pinVerified && <RouteWatermark user={user} accessReason={accessReason} />}

        {/* Header */}
        <div className="p-3 border-b border-red-500/30 bg-red-900/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>🗺️</span>
            <span className="font-bold text-red-300 text-sm">Predicted Escape Routes</span>
            <span className="text-xs bg-red-900 text-red-300 px-1.5 py-0.5 rounded font-bold">CLASSIFIED</span>
          </div>
          {pinVerified && (
            <span className="text-xs text-green-400 flex items-center gap-1">
              <span className="pulse-dot bg-green-500 text-green-500" />
              Verified
            </span>
          )}
        </div>

        <div className="p-4">
          {!pinVerified ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-3">🔒</div>
              <p className="text-sm text-dashboard-muted mb-4">
                PIN verification required to access classified route intelligence.
              </p>
              <button
                onClick={() => setShowPinModal(true)}
                className="bg-red-700 hover:bg-red-600 text-white font-bold px-5 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2 mx-auto"
              >
                🔓 Enter Security PIN
              </button>
              <p className="text-xs text-dashboard-muted/60 mt-3">
                Access logged with your identity, time, and reason
              </p>
            </div>
          ) : routeData ? (
            <div className="space-y-4">
              {/* Incident Summary */}
              <div className="bg-red-900/20 border border-red-500/20 rounded-lg p-3 text-xs space-y-1">
                <div className="font-semibold text-red-300 mb-1">Source Incident: {incident.reference_number}</div>
                <div className="text-dashboard-muted">Approach: <span className="text-white">{incident.approach_direction || 'Unknown'}</span></div>
                <div className="text-dashboard-muted">Vehicles: <span className="text-white">{incident.vehicle_types?.join(', ') || 'Unknown'}</span></div>
                <div className="text-dashboard-muted">Est. Speed: <span className="text-white">~{routeData.estimatedSpeedKmh} km/h</span></div>
                <div className="text-dashboard-muted">Access Reason: <span className="text-orange-300 uppercase">{accessReason?.replace(/_/g, ' ')}</span></div>
              </div>

              {/* Route Legend */}
              <div className="space-y-2">
                <div className="text-xs text-dashboard-muted font-semibold uppercase">Route Predictions</div>
                <RouteLegend color="bg-red-500" label="Primary Escape Route" desc="Most likely — based on approach direction" />
                <RouteLegend color="bg-orange-500" label="Secondary Route" desc="Alternative — terrain analysis" />
                <RouteLegend color="bg-yellow-500" label="Tertiary Route" desc="Possible — historical pattern" />
                <RouteLegend color="bg-blue-500" label="Interception Points" desc="Recommended blocking positions" isCheckpoint />
              </div>

              {/* Interception Points */}
              <div>
                <div className="text-xs text-dashboard-muted font-semibold uppercase mb-2">Interception ETA</div>
                <div className="space-y-2">
                  {routeData.interceptionPoints?.map((pt, i) => (
                    <div key={i} className="flex items-center justify-between bg-blue-900/20 border border-blue-500/20 rounded-lg px-3 py-2 text-xs">
                      <div>
                        <div className="font-medium text-blue-300">🚔 {pt.label}</div>
                        <div className="text-dashboard-muted">{pt.dist_km}km · {pt.route} route</div>
                      </div>
                      <div className="text-right">
                        <div className={`font-bold ${pt.priority === 'HIGH' ? 'text-red-400' : 'text-yellow-400'}`}>
                          {pt.eta_minutes} min
                        </div>
                        <div className="text-dashboard-muted">ETA</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Access Audit Notice */}
              <div className="text-xs text-red-400/70 bg-red-900/10 border border-red-500/10 rounded p-2">
                ⚠️ This session is logged: {user?.full_name} · {accessReason?.replace(/_/g, ' ')} · {new Date().toLocaleTimeString()}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

function RouteLegend({ color, label, desc, isCheckpoint }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      {isCheckpoint ? (
        <div className={`w-4 h-4 rounded-full ${color} flex-shrink-0 mt-0.5`} />
      ) : (
        <div className={`w-6 h-2 rounded-full ${color} flex-shrink-0 mt-1.5 opacity-80`} />
      )}
      <div>
        <div className="text-white font-medium">{label}</div>
        <div className="text-dashboard-muted">{desc}</div>
      </div>
    </div>
  );
}
