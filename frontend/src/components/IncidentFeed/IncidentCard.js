import React, { useState } from 'react';
import { INCIDENT_TYPES, THREAT_LEVELS } from '../../utils/constants';
import { formatTimeAgo, formatNigeriaTime } from '../../utils/helpers';

const LEVEL_COLORS = {
  1: 'text-gray-400 bg-gray-900/50',
  2: 'text-blue-400 bg-blue-900/30',
  3: 'text-yellow-400 bg-yellow-900/30',
  4: 'text-orange-400 bg-orange-900/30',
  5: 'text-red-400 bg-red-900/40 border border-red-500/30',
};

export default function IncidentCard({ incident }) {
  const [expanded, setExpanded] = useState(false);
  const levelCfg = THREAT_LEVELS[incident.threat_level] || THREAT_LEVELS[3];

  return (
    <div
      className={`p-3 hover:bg-dashboard-border/20 transition-colors cursor-pointer ${incident.is_ongoing ? 'border-l-2 border-red-500' : ''}`}
      onClick={() => setExpanded((v) => !v)}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          {incident.is_ongoing && (
            <span className="pulse-dot bg-red-500 text-red-500 flex-shrink-0" />
          )}
          <span className="text-white font-semibold text-sm truncate">
            {incident.community_name}
          </span>
          <span className="text-dashboard-muted text-xs flex-shrink-0">· {incident.state}</span>
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded flex-shrink-0 ${LEVEL_COLORS[incident.threat_level]}`}>
          L{incident.threat_level}
        </span>
      </div>

      {/* Incident type + time */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-orange-300">
          {INCIDENT_TYPES[incident.incident_type] || incident.incident_type}
        </span>
        <span className="text-xs text-dashboard-muted">{formatTimeAgo(incident.incident_at)}</span>
      </div>

      {/* Description preview */}
      <p className="text-xs text-dashboard-muted leading-relaxed line-clamp-2">
        {incident.description}
      </p>

      {/* Tags row */}
      <div className="flex items-center gap-2 mt-2 flex-wrap">
        {incident.is_ongoing && (
          <span className="text-xs bg-red-900/50 text-red-300 px-1.5 py-0.5 rounded font-medium">ONGOING</span>
        )}
        {incident.casualties_reported > 0 && (
          <span className="text-xs bg-red-900/50 text-red-300 px-1.5 py-0.5 rounded">
            🩸 {incident.casualties_reported} casualt{incident.casualties_reported > 1 ? 'ies' : 'y'}
          </span>
        )}
        {incident.group_name && (
          <span className="text-xs bg-dashboard-dark text-dashboard-muted px-1.5 py-0.5 rounded truncate max-w-32">
            {incident.group_name}
          </span>
        )}
        {!incident.is_verified && (
          <span className="text-xs bg-yellow-900/30 text-yellow-500 px-1.5 py-0.5 rounded">Unverified</span>
        )}
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-dashboard-border/50 space-y-2 animate-fade-in">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Detail label="Ref #" value={incident.reference_number} />
            <Detail label="Time" value={formatNigeriaTime(incident.incident_at)} />
            {incident.approach_direction && (
              <Detail label="Approach" value={incident.approach_direction} />
            )}
            {incident.estimated_persons && (
              <Detail label="Est. Persons" value={`~${incident.estimated_persons}`} />
            )}
            {incident.weapons_observed?.length > 0 && (
              <Detail label="Weapons" value={incident.weapons_observed.join(', ')} className="col-span-2" />
            )}
            {incident.vehicle_types?.length > 0 && (
              <Detail label="Vehicles" value={incident.vehicle_types.join(', ')} className="col-span-2" />
            )}
            <Detail label="Reporter" value={incident.reporter_name || 'Anonymous'} />
            <Detail label="Verified" value={incident.is_verified ? '✅ Yes' : '❌ No'} />
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value, className = '' }) {
  return (
    <div className={className}>
      <span className="text-dashboard-muted">{label}: </span>
      <span className="text-white">{value}</span>
    </div>
  );
}
