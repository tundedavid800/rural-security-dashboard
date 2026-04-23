import React, { useState } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { getHospitalsNearby } from '../../utils/geoUtils';
import { INJURY_MAP } from '../../data/sampleHospitals';
import { INCIDENT_TYPES } from '../../utils/constants';

export default function HospitalAlert({ incident }) {
  const { hospitals, communities } = useDashboard();
  const [expanded, setExpanded] = useState(null);

  if (!incident) return (
    <div className="card p-4 text-center text-dashboard-muted text-sm py-8">
      <span className="text-3xl block mb-2">🏥</span>
      Select an incident to view hospital alerts
    </div>
  );

  const attackCommunity = communities.find((c) => c.id === incident.community_id);
  const lat = parseFloat(incident.latitude) || parseFloat(attackCommunity?.latitude);
  const lon = parseFloat(incident.longitude) || parseFloat(attackCommunity?.longitude);

  const nearbyHospitals = getHospitalsNearby(hospitals, lat, lon, 100).slice(0, 3);
  const injuryTypes = INJURY_MAP[incident.incident_type] || INJURY_MAP.default;
  const isMassCasualty = (incident.casualties_reported || 0) >= 10;

  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-3 bg-pink-900/20 border-b border-pink-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>🏥</span>
          <span className="font-bold text-white text-sm">Hospital Alert System</span>
        </div>
        <div className="flex items-center gap-2">
          {isMassCasualty && (
            <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
              MASS CASUALTY
            </span>
          )}
          <span className="text-xs text-dashboard-muted">{nearbyHospitals.length} hospitals notified</span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Alert content summary */}
        <div className="bg-dashboard-dark rounded-lg p-3 text-xs space-y-2 border border-dashboard-border">
          <div className="font-semibold text-white mb-1">Alert Content Broadcast</div>
          <InfoRow label="Attack Type" value={INCIDENT_TYPES[incident.incident_type] || incident.incident_type} />
          <InfoRow label="Expected Injuries" value={injuryTypes.join(', ')} highlight />
          <InfoRow label="Reported Casualties" value={`${incident.casualties_reported || 0} person(s)`} />
          <InfoRow label="Mass Casualty Event" value={isMassCasualty ? '✅ YES — MCI Protocol Activated' : 'No'} />
          <InfoRow label="GPS (Attack Site)" value={`${parseFloat(lat).toFixed(5)}, ${parseFloat(lon).toFixed(5)}`} mono />
        </div>

        {isMassCasualty && (
          <div className="bg-red-900/30 border border-red-500/40 rounded-lg p-3 text-xs">
            <div className="font-bold text-red-300 mb-1">🆘 Federal Ministry of Health Notified</div>
            <div className="text-red-400/80">Mass casualty threshold (10+) reached. Air evacuation support has been requested.</div>
          </div>
        )}

        {/* Hospitals list */}
        <div>
          <div className="text-xs text-dashboard-muted font-semibold uppercase mb-3">Hospitals Alerted (Nearest 3 within 100km)</div>
          <div className="space-y-3">
            {nearbyHospitals.map((h, i) => {
              const arrivalMin = Math.round((h.distance_km / 40) * 60 + 15);
              const isOpen = expanded === h.id;
              return (
                <div
                  key={h.id}
                  className={`border rounded-xl overflow-hidden transition-all ${i === 0 ? 'border-green-500/40 bg-green-900/10' : 'border-dashboard-border bg-dashboard-dark'}`}
                >
                  <button
                    className="w-full flex items-center justify-between px-4 py-3 text-left"
                    onClick={() => setExpanded(isOpen ? null : h.id)}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${i === 0 ? 'bg-green-600' : 'bg-dashboard-border'} text-white`}>
                        {i + 1}
                      </span>
                      <div>
                        <div className="font-medium text-white text-sm">{h.name}</div>
                        <div className="text-xs text-dashboard-muted">{h.lga}, {h.state}</div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <div className="text-white font-bold text-sm">{h.distance_km} km</div>
                      <div className="text-xs text-orange-300">~{arrivalMin} min ETA</div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 border-t border-dashboard-border pt-3 space-y-2 text-xs">
                      <div className="grid grid-cols-3 gap-2 mb-2">
                        <CapBadge label="Surgery" active={h.has_surgery} />
                        <CapBadge label="Blood Bank" active={h.has_blood_bank} />
                        <CapBadge label="ICU" active={h.has_icu} />
                      </div>
                      <InfoRow label="Bed Capacity" value={h.bed_capacity ? `${h.bed_capacity} beds` : 'Unknown'} />
                      <InfoRow label="Emergency Line" value={h.emergency_phone} mono />
                      {h.medical_director_email && <InfoRow label="Medical Director" value={h.medical_director_email} />}
                      <div className="flex gap-2 mt-3">
                        <div className="flex-1 bg-green-900/30 border border-green-500/30 rounded px-2 py-1.5 text-center">
                          <div className="text-green-400 font-bold">✅ SMS Sent</div>
                        </div>
                        {h.emergency_whatsapp && (
                          <div className="flex-1 bg-blue-900/30 border border-blue-500/30 rounded px-2 py-1.5 text-center">
                            <div className="text-blue-400 font-bold">💬 WhatsApp Sent</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {nearbyHospitals.length === 0 && (
              <p className="text-dashboard-muted text-sm text-center py-4">No hospitals within 100km of this incident.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, highlight, mono }) {
  return (
    <div className="flex gap-2">
      <span className="text-dashboard-muted w-36 flex-shrink-0">{label}:</span>
      <span className={`${highlight ? 'text-orange-300' : mono ? 'font-mono text-blue-300' : 'text-white'} break-all`}>{value}</span>
    </div>
  );
}

function CapBadge({ label, active }) {
  return (
    <div className={`rounded px-2 py-1 text-center text-xs ${active ? 'bg-green-900/40 text-green-400 border border-green-500/30' : 'bg-dashboard-dark text-dashboard-muted border border-dashboard-border'}`}>
      {active ? '✓' : '✗'} {label}
    </div>
  );
}
