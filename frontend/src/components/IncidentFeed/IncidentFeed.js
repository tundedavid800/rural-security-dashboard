import React, { useState } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import IncidentCard from './IncidentCard';

export default function IncidentFeed() {
  const { incidents } = useDashboard();
  const [filter, setFilter] = useState('all');

  const filtered = incidents.filter((inc) => {
    if (filter === 'active') return inc.is_ongoing;
    if (filter === 'high') return inc.threat_level >= 4;
    if (filter === 'unverified') return !inc.is_verified;
    return true;
  });

  return (
    <div className="card flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-dashboard-border flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="font-bold text-white flex items-center gap-2">
            <span className="pulse-dot bg-red-500 text-red-500" />
            Live Incident Feed
          </h2>
          <p className="text-xs text-dashboard-muted mt-0.5">{filtered.length} of {incidents.length} incidents</p>
        </div>
        <div className="text-xs text-dashboard-muted bg-red-900/20 border border-red-500/20 rounded px-2 py-1">
          🔴 LIVE
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 py-2 border-b border-dashboard-border flex gap-1 flex-shrink-0 overflow-x-auto">
        {[
          { key: 'all', label: 'All' },
          { key: 'active', label: '🔴 Active' },
          { key: 'high', label: '⚠️ High Threat' },
          { key: 'unverified', label: '❓ Unverified' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              filter === f.key
                ? 'bg-blue-600 text-white'
                : 'bg-dashboard-dark text-dashboard-muted hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-dashboard-border/50">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-dashboard-muted text-sm">
            <span className="text-3xl mb-2">✅</span>
            No incidents match this filter
          </div>
        ) : (
          filtered.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))
        )}
      </div>
    </div>
  );
}
