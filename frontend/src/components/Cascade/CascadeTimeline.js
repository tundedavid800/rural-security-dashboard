import React from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { SAMPLE_COMMUNITIES } from '../../data/sampleData';
import { getCommunitiesInCascade } from '../../utils/geoUtils';
import { formatTimeAgo } from '../../utils/helpers';

const ZONE_STYLES = {
  immediate: { label: 'IMMEDIATE', color: 'text-red-400', bg: 'bg-red-900/30', border: 'border-red-500/40', icon: '🔴' },
  warning:   { label: 'WARNING',   color: 'text-orange-400', bg: 'bg-orange-900/25', border: 'border-orange-500/30', icon: '⚠️' },
  awareness: { label: 'AWARENESS', color: 'text-yellow-400', bg: 'bg-yellow-900/20', border: 'border-yellow-500/20', icon: '📢' },
};

export default function CascadeTimeline({ incident }) {
  const { communities } = useDashboard();

  if (!incident) return (
    <div className="card p-4 text-center text-dashboard-muted text-sm py-6">
      <span className="text-3xl block mb-2">🔄</span>
      Select an incident to view cascade alerts
    </div>
  );

  const attackCommunity = communities.find((c) => c.id === incident.community_id);
  const lat = parseFloat(incident.latitude) || parseFloat(attackCommunity?.latitude);
  const lon = parseFloat(incident.longitude) || parseFloat(attackCommunity?.longitude);

  const affected = getCommunitiesInCascade(
    communities.filter((c) => c.id !== incident.community_id),
    lat, lon
  );

  const byZone = {
    immediate: affected.filter((c) => c.cascade.zone === 'immediate'),
    warning:   affected.filter((c) => c.cascade.zone === 'warning'),
    awareness: affected.filter((c) => c.cascade.zone === 'awareness'),
  };

  const totalNotified = affected.length;
  const incidentTime = new Date(incident.incident_at);

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-orange-900/15 border-b border-orange-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>🔄</span>
          <span className="font-bold text-white text-sm">Cascade Alert Timeline</span>
        </div>
        <span className="text-xs bg-orange-900/50 text-orange-300 px-2 py-0.5 rounded border border-orange-500/30">
          {totalNotified} communities notified
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(byZone).map(([zone, comms]) => {
            const s = ZONE_STYLES[zone];
            return (
              <div key={zone} className={`rounded-lg p-3 text-center border ${s.border} ${s.bg}`}>
                <div className="text-xl mb-1">{s.icon}</div>
                <div className={`font-bold text-xl ${s.color}`}>{comms.length}</div>
                <div className="text-xs text-dashboard-muted">{s.label}</div>
              </div>
            );
          })}
        </div>

        {/* Visual timeline */}
        <div className="space-y-1">
          <div className="text-xs text-dashboard-muted font-semibold uppercase mb-2">Notification Timeline</div>

          {/* Incident origin */}
          <TimelineRow
            icon="🎯"
            title={`Attack reported — ${attackCommunity?.name || 'Unknown'}`}
            subtitle={`${attackCommunity?.state} State`}
            time="T+0:00"
            color="text-red-400"
            bg="bg-red-900/30"
            border="border-red-500/40"
          />

          <TimelineRow icon="🚨" title="Security contacts alerted (SMS + WhatsApp)" subtitle="Army, Police, DSS, LGA, NGOs" time="T+0:15" color="text-red-400" bg="bg-red-900/20" border="border-red-500/20" />

          {byZone.immediate.length > 0 && (
            <TimelineRow
              icon="🔴"
              title={`${byZone.immediate.length} communities — IMMEDIATE ZONE`}
              subtitle={byZone.immediate.map((c) => `${c.name} (${c.distance_km}km)`).join(', ')}
              time="T+0:30"
              color="text-red-400"
              bg="bg-red-900/20"
              border="border-red-500/20"
            />
          )}
          {byZone.warning.length > 0 && (
            <TimelineRow
              icon="⚠️"
              title={`${byZone.warning.length} communities — WARNING ZONE`}
              subtitle={byZone.warning.map((c) => `${c.name} (${c.distance_km}km)`).join(', ')}
              time="T+0:45"
              color="text-orange-400"
              bg="bg-orange-900/15"
              border="border-orange-500/20"
            />
          )}
          {byZone.awareness.length > 0 && (
            <TimelineRow
              icon="📢"
              title={`${byZone.awareness.length} communities — AWARENESS ZONE`}
              subtitle={byZone.awareness.map((c) => `${c.name} (${c.distance_km}km)`).join(', ')}
              time="T+1:00"
              color="text-yellow-400"
              bg="bg-yellow-900/10"
              border="border-yellow-500/20"
            />
          )}
          <TimelineRow icon="🏥" title="Hospitals alerted (nearest 3 within 100km)" subtitle="Emergency protocols activated" time="T+0:30" color="text-pink-400" bg="bg-pink-900/15" border="border-pink-500/20" />
          <TimelineRow icon="🏫" title="Schools alerted (within 80km)" subtitle="Safety zones assigned: EVACUATION / RED / AMBER / GREEN" time="T+0:30" color="text-yellow-400" bg="bg-yellow-900/10" border="border-yellow-500/10" />
        </div>

        {/* Detailed community list */}
        {affected.length > 0 && (
          <div>
            <div className="text-xs text-dashboard-muted font-semibold uppercase mb-2">Community Alert Details</div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {affected.map((c) => {
                const s = ZONE_STYLES[c.cascade.zone];
                return (
                  <div key={c.id} className={`flex items-center justify-between rounded-lg px-3 py-2 border ${s.border} ${s.bg} text-xs`}>
                    <div>
                      <span className="text-white font-medium">{c.name}</span>
                      <span className="text-dashboard-muted ml-1">· {c.state}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-dashboard-muted">{c.distance_km} km</span>
                      <span className={`font-bold ${s.color}`}>{s.icon} {c.cascade.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TimelineRow({ icon, title, subtitle, time, color, bg, border }) {
  return (
    <div className={`flex items-start gap-3 rounded-lg px-3 py-2.5 border ${border} ${bg}`}>
      <span className="text-base flex-shrink-0 mt-0.5">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className={`font-medium text-xs ${color}`}>{title}</div>
        <div className="text-dashboard-muted text-xs truncate">{subtitle}</div>
      </div>
      <div className="text-xs text-dashboard-muted font-mono flex-shrink-0">{time}</div>
    </div>
  );
}
