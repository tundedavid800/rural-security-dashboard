import React from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { getThreatConfig, formatTimeAgo, formatPopulation } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

export default function CommunityCard({ community }) {
  const { setSelectedCommunity, updateCommunityStatus } = useDashboard();
  const { isAuthorized } = useAuth();
  const cfg = getThreatConfig(community.threat_status);

  function handleStatusUpdate(newStatus) {
    updateCommunityStatus(community.id, newStatus);
    toast.success(`${community.name} status updated to ${newStatus.toUpperCase()}`);
  }

  return (
    <div
      className="card p-4 hover:border-blue-500/50 transition-colors cursor-pointer group"
      onClick={() => setSelectedCommunity(community)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="font-bold text-white text-base group-hover:text-blue-300 transition-colors">
            {community.name}
          </h3>
          <p className="text-xs text-dashboard-muted mt-0.5">
            {community.lga} LGA · {community.state}
          </p>
        </div>
        <span
          className="threat-badge text-xs px-2 py-1 rounded-full font-bold flex-shrink-0"
          style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}40` }}
        >
          <span className="pulse-dot mr-1" style={{ color: cfg.color, background: cfg.color }} />
          {cfg.label}
        </span>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <Stat
          icon="👥"
          value={formatPopulation(community.population)}
          label="Population"
        />
        <Stat
          icon="⚠️"
          value={community.total_incidents || 0}
          label="Total"
          valueClass={community.total_incidents > 20 ? 'text-red-400' : 'text-white'}
        />
        <Stat
          icon="📅"
          value={community.incidents_30d || 0}
          label="30d"
          valueClass={community.incidents_30d > 5 ? 'text-orange-400' : community.incidents_30d > 0 ? 'text-yellow-400' : 'text-green-400'}
        />
      </div>

      {/* Last incident */}
      <div className="flex items-center gap-2 mb-3 text-xs">
        <span className="text-dashboard-muted">Last incident:</span>
        <span className={community.last_incident_at ? 'text-orange-300' : 'text-green-400'}>
          {community.last_incident_at ? formatTimeAgo(community.last_incident_at) : 'None recorded'}
        </span>
      </div>

      {/* Security Contact */}
      <div className="border-t border-dashboard-border/50 pt-3 text-xs space-y-1">
        <div className="font-semibold text-dashboard-muted uppercase tracking-wide text-xs">Security Contact</div>
        <div className="flex items-center gap-2">
          <span className="text-blue-400">👮</span>
          <div>
            <div className="text-white font-medium">{community.security_contact_name}</div>
            <div className="text-dashboard-muted">{community.security_contact_unit}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-green-400">
          <span>📞</span>
          <a
            href={`tel:${community.security_contact_phone}`}
            onClick={(e) => e.stopPropagation()}
            className="hover:underline font-mono"
          >
            {community.security_contact_phone}
          </a>
        </div>
      </div>

      {/* Quick Status Change (Admin/Commander only) */}
      {isAuthorized('admin', 'security_commander') && (
        <div className="mt-3 border-t border-dashboard-border/50 pt-3">
          <div className="text-xs text-dashboard-muted mb-2">Quick Status Update:</div>
          <div className="flex gap-1">
            {['green', 'yellow', 'red'].map((s) => (
              <button
                key={s}
                onClick={(e) => { e.stopPropagation(); handleStatusUpdate(s); }}
                className={`flex-1 py-1 rounded text-xs font-bold transition-all ${
                  community.threat_status === s
                    ? `ring-2 ${s === 'green' ? 'ring-green-500' : s === 'yellow' ? 'ring-yellow-500' : 'ring-red-500'}`
                    : 'opacity-50 hover:opacity-100'
                } ${s === 'green' ? 'bg-green-900/50 text-green-400' : s === 'yellow' ? 'bg-yellow-900/50 text-yellow-400' : 'bg-red-900/50 text-red-400'}`}
              >
                {s === 'green' ? '✅' : s === 'yellow' ? '⚠️' : '🔴'}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ icon, value, label, valueClass = 'text-white' }) {
  return (
    <div className="bg-dashboard-dark rounded p-2 text-center">
      <div className="text-base mb-0.5">{icon}</div>
      <div className={`font-bold text-sm ${valueClass}`}>{value}</div>
      <div className="text-xs text-dashboard-muted">{label}</div>
    </div>
  );
}
