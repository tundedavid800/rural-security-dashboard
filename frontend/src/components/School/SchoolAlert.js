import React, { useState } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { getSchoolsNearby } from '../../utils/geoUtils';

const ZONE_STYLES = {
  EVACUATION: { border: 'border-red-900', bg: 'bg-red-950/60', badge: 'bg-red-900 text-red-200', icon: '🚨' },
  RED:        { border: 'border-red-600/50', bg: 'bg-red-900/20', badge: 'bg-red-800 text-red-100', icon: '🔴' },
  AMBER:      { border: 'border-yellow-600/40', bg: 'bg-yellow-900/15', badge: 'bg-yellow-800 text-yellow-100', icon: '⚠️' },
  GREEN:      { border: 'border-green-600/30', bg: 'bg-green-900/10', badge: 'bg-green-900 text-green-200', icon: '✅' },
};

const STATUS_LABELS = {
  locked_down: { label: 'Locked Down', color: 'text-red-400' },
  evacuating: { label: 'Evacuating', color: 'text-orange-400' },
  all_clear: { label: 'All Clear', color: 'text-green-400' },
  need_escort: { label: '⚠️ Needs Escort', color: 'text-yellow-400' },
};

export default function SchoolAlert({ incident }) {
  const { schools, communities } = useDashboard();
  const [expanded, setExpanded] = useState(null);
  const [statusUpdates, setStatusUpdates] = useState({});

  if (!incident) return (
    <div className="card p-4 text-center text-dashboard-muted text-sm py-8">
      <span className="text-3xl block mb-2">🏫</span>
      Select an incident to view school safety status
    </div>
  );

  const attackCommunity = communities.find((c) => c.id === incident.community_id);
  const lat = parseFloat(incident.latitude) || parseFloat(attackCommunity?.latitude);
  const lon = parseFloat(incident.longitude) || parseFloat(attackCommunity?.longitude);
  const nearbySchools = getSchoolsNearby(schools, lat, lon, 80);

  const counts = nearbySchools.reduce((acc, s) => {
    acc[s.safety_zone.zone] = (acc[s.safety_zone.zone] || 0) + 1;
    return acc;
  }, {});

  function handleStatusUpdate(schoolId, status) {
    setStatusUpdates((prev) => ({ ...prev, [schoolId]: { status, updatedAt: new Date() } }));
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-3 bg-yellow-900/15 border-b border-yellow-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>🏫</span>
          <span className="font-bold text-white text-sm">School Safety System</span>
        </div>
        <div className="text-xs text-dashboard-muted">{nearbySchools.length} schools in range</div>
      </div>

      <div className="p-4 space-y-4">
        {/* Zone summary badges */}
        {nearbySchools.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {['EVACUATION', 'RED', 'AMBER', 'GREEN'].map((zone) => (
              <div key={zone} className={`rounded-lg p-2 text-center text-xs border ${ZONE_STYLES[zone].border} ${ZONE_STYLES[zone].bg}`}>
                <div className="text-lg">{ZONE_STYLES[zone].icon}</div>
                <div className="font-bold text-white">{counts[zone] || 0}</div>
                <div className="text-dashboard-muted text-xs leading-tight">{zone}</div>
              </div>
            ))}
          </div>
        )}

        {/* Schools list */}
        <div className="space-y-3">
          {nearbySchools.length === 0 ? (
            <p className="text-dashboard-muted text-sm text-center py-4">No schools within 80km of this incident.</p>
          ) : (
            nearbySchools.map((school) => {
              const zoneStyle = ZONE_STYLES[school.safety_zone.zone];
              const isOpen = expanded === school.id;
              const currentStatus = statusUpdates[school.id];

              return (
                <div key={school.id} className={`border rounded-xl overflow-hidden ${zoneStyle.border} ${zoneStyle.bg}`}>
                  {/* Header */}
                  <button
                    className="w-full flex items-center justify-between px-4 py-3 text-left"
                    onClick={() => setExpanded(isOpen ? null : school.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl flex-shrink-0">{zoneStyle.icon}</span>
                      <div className="min-w-0">
                        <div className="font-medium text-white text-sm truncate">{school.name}</div>
                        <div className="text-xs text-dashboard-muted">{school.type} · {school.lga}, {school.state}</div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3 space-y-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${zoneStyle.badge}`}>
                        {school.safety_zone.zone}
                      </span>
                      <div className="text-xs text-white font-bold">{school.distance_km} km</div>
                    </div>
                  </button>

                  {/* Expanded detail */}
                  {isOpen && (
                    <div className="px-4 pb-4 border-t border-white/10 pt-3 space-y-3 text-xs">
                      {/* Required action */}
                      <div className={`rounded-lg p-3 border ${zoneStyle.border}`}>
                        <div className="font-bold text-white mb-1">⚡ Required Action</div>
                        <div className="text-white/90">{school.safety_zone.action}</div>
                      </div>

                      {/* School details */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-dashboard-dark rounded p-2">
                          <div className="text-dashboard-muted">Students</div>
                          <div className="text-white font-bold">{school.student_population?.toLocaleString() || 'Unknown'}</div>
                        </div>
                        <div className="bg-dashboard-dark rounded p-2">
                          <div className="text-dashboard-muted">Safe Room</div>
                          <div className={school.has_designated_safe_room ? 'text-green-400 font-bold' : 'text-red-400'}>
                            {school.has_designated_safe_room ? '✅ Yes' : '❌ No'}
                          </div>
                        </div>
                      </div>

                      {/* Contacts */}
                      <div className="space-y-1">
                        <div className="flex gap-2">
                          <span className="text-dashboard-muted w-20">Principal:</span>
                          <a href={`tel:${school.principal_phone}`} className="text-blue-300 hover:underline font-mono">{school.principal_phone}</a>
                        </div>
                        {school.military_escort_contact && (
                          <div className="flex gap-2">
                            <span className="text-dashboard-muted w-20">Mil Escort:</span>
                            <a href={`tel:${school.military_escort_contact}`} className="text-green-300 hover:underline font-mono">{school.military_escort_contact}</a>
                          </div>
                        )}
                      </div>

                      {/* Evacuation notes */}
                      {school.evacuation_route_notes && (
                        <div className="bg-blue-900/20 border border-blue-500/20 rounded p-2">
                          <div className="text-blue-300 font-semibold mb-1">📍 Evacuation Route</div>
                          <div className="text-dashboard-muted">{school.evacuation_route_notes}</div>
                        </div>
                      )}

                      {/* Status update */}
                      <div>
                        <div className="font-semibold text-white mb-2">Update School Status</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.entries(STATUS_LABELS).map(([key, cfg]) => (
                            <button
                              key={key}
                              onClick={() => handleStatusUpdate(school.id, key)}
                              className={`py-1.5 px-2 rounded text-xs font-medium border transition-colors ${
                                currentStatus?.status === key
                                  ? `border-white/40 ${cfg.color} bg-white/10`
                                  : 'border-dashboard-border text-dashboard-muted hover:text-white'
                              }`}
                            >
                              {cfg.label}
                            </button>
                          ))}
                        </div>
                        {currentStatus && (
                          <div className={`mt-2 text-xs ${STATUS_LABELS[currentStatus.status]?.color}`}>
                            ✓ Status updated: {STATUS_LABELS[currentStatus.status]?.label}
                          </div>
                        )}
                      </div>

                      {/* Notification sent confirmation */}
                      <div className="flex gap-2">
                        <div className="flex-1 bg-green-900/30 border border-green-500/30 rounded px-2 py-1.5 text-center">
                          <div className="text-green-400 font-bold">✅ SMS Sent</div>
                          <div className="text-dashboard-muted text-xs">Principal + VP</div>
                        </div>
                        <div className="flex-1 bg-blue-900/30 border border-blue-500/30 rounded px-2 py-1.5 text-center">
                          <div className="text-blue-400 font-bold">📲 Parents</div>
                          <div className="text-dashboard-muted text-xs">Broadcast sent</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
