import React, { useState } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import SecurityMap from '../components/Map/SecurityMap';
import IncidentFeed from '../components/IncidentFeed/IncidentFeed';
import CommunityCard from '../components/Community/CommunityCard';
import PatternPanel from '../components/PatternAnalysis/PatternPanel';
import AlertPanel from '../components/Alerts/AlertPanel';
import { useDashboard } from '../context/DashboardContext';

const VIEWS = {
  communities: 'Community Profiles',
  alerts: 'Alert Log',
  patterns: 'Pattern Analysis',
};

export default function DashboardPage() {
  const { filteredCommunities, activeFilter, setActiveFilter, summary } = useDashboard();
  const [rightPanel, setRightPanel] = useState('communities');
  const [bottomVisible, setBottomVisible] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-dashboard-dark">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        {/* Dashboard Body */}
        <div className="flex-1 flex gap-4 p-4 overflow-hidden min-h-0">

          {/* CENTER: Map + Pattern Analysis */}
          <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-hidden">
            {/* Summary Stats Bar */}
            <div className="flex gap-3 flex-shrink-0">
              <SummaryStat
                label="Total Communities"
                value={summary.communities.total}
                icon="🏘️"
                color="text-white"
              />
              <SummaryStat
                label="Active Threats"
                value={summary.communities.red}
                icon="🔴"
                color="text-red-400"
                highlighted={summary.communities.red > 0}
              />
              <SummaryStat
                label="On Alert"
                value={summary.communities.yellow}
                icon="⚠️"
                color="text-yellow-400"
              />
              <SummaryStat
                label="24h Incidents"
                value={summary.incidents_24h}
                icon="📋"
                color="text-blue-400"
              />
              <SummaryStat
                label="Pending Alerts"
                value={summary.active_alerts}
                icon="🚨"
                color="text-orange-400"
                highlighted={summary.active_alerts > 0}
              />
            </div>

            {/* Map Filter Bar */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-xs text-dashboard-muted">Filter map:</span>
              {[
                { key: 'all', label: 'All Communities', count: summary.communities.total },
                { key: 'red', label: '🔴 Active Threats', count: summary.communities.red },
                { key: 'yellow', label: '⚠️ On Alert', count: summary.communities.yellow },
                { key: 'green', label: '✅ Safe', count: summary.communities.green },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setActiveFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    activeFilter === f.key
                      ? 'bg-blue-600 text-white'
                      : 'bg-dashboard-panel text-dashboard-muted hover:text-white border border-dashboard-border'
                  }`}
                >
                  {f.label}
                  <span className="bg-white/20 rounded-full px-1.5 py-0.5 text-xs">{f.count}</span>
                </button>
              ))}
            </div>

            {/* Map */}
            <div className="flex-1 min-h-0">
              <SecurityMap />
            </div>

            {/* Pattern Analysis (collapsible) */}
            <div className="flex-shrink-0">
              <button
                onClick={() => setBottomVisible((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-2 card text-sm text-dashboard-muted hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2">
                  <span>📊</span>
                  <span>Pattern Analysis & Intelligence Charts</span>
                </span>
                <span>{bottomVisible ? '▲' : '▼'}</span>
              </button>
              {bottomVisible && (
                <div className="h-80 mt-2">
                  <PatternPanel />
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div className="w-96 flex-shrink-0 flex flex-col gap-4 overflow-hidden">
            {/* Panel Tab Switcher */}
            <div className="flex gap-1 flex-shrink-0 card p-1">
              {Object.entries(VIEWS).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setRightPanel(key)}
                  className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${
                    rightPanel === key
                      ? 'bg-blue-600 text-white'
                      : 'text-dashboard-muted hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Incident Feed (always visible, upper half) */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <IncidentFeed />
            </div>

            {/* Switchable lower panel */}
            <div className="h-96 flex-shrink-0 overflow-hidden">
              {rightPanel === 'communities' && <CommunitiesPanel communities={filteredCommunities} />}
              {rightPanel === 'alerts' && <AlertPanel />}
              {rightPanel === 'patterns' && <PatternPanel />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryStat({ label, value, icon, color, highlighted }) {
  return (
    <div className={`card px-4 py-2.5 flex items-center gap-3 flex-1 min-w-0 ${highlighted ? 'border-red-500/50 bg-red-900/10' : ''}`}>
      <span className="text-xl flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className={`text-2xl font-bold ${color} leading-tight`}>{value}</div>
        <div className="text-xs text-dashboard-muted truncate">{label}</div>
      </div>
    </div>
  );
}

function CommunitiesPanel({ communities }) {
  return (
    <div className="card h-full flex flex-col">
      <div className="p-3 border-b border-dashboard-border flex-shrink-0">
        <h3 className="font-bold text-white text-sm">Community Profiles</h3>
        <p className="text-xs text-dashboard-muted">{communities.length} communities</p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {communities.map((c) => (
          <CommunityCard key={c.id} community={c} />
        ))}
      </div>
    </div>
  );
}
