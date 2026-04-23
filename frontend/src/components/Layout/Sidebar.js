import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDashboard } from '../../context/DashboardContext';
import { ROLES } from '../../utils/constants';

const NAV_ITEMS = [
  { to: '/', icon: '🗺️', label: 'Live Dashboard', roles: ['admin', 'security_commander', 'army_liaison', 'police_commander', 'dss_officer', 'community_reporter', 'observer', 'medical_responder', 'school_safety_officer'] },
  { to: '/report', icon: '📋', label: 'Report Incident', roles: ['admin', 'security_commander', 'army_liaison', 'police_commander', 'dss_officer', 'community_reporter'] },
  { to: '/reports', icon: '📊', label: 'Intelligence Reports', roles: ['admin', 'security_commander', 'army_liaison', 'police_commander', 'dss_officer'] },
  { to: '/incident-detail', icon: '🚨', label: 'Incident Detail', roles: ['admin', 'security_commander', 'army_liaison', 'police_commander', 'dss_officer', 'medical_responder', 'school_safety_officer'] },
  { to: '/recipients', icon: '📋', label: 'Recipient Registry', roles: ['admin', 'security_commander'] },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { summary } = useDashboard();
  const navigate = useNavigate();

  return (
    <aside className="w-64 bg-dashboard-panel border-r border-dashboard-border flex flex-col flex-shrink-0">
      {/* Logo / Branding */}
      <div className="p-5 border-b border-dashboard-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center text-xl flex-shrink-0">
            🛡️
          </div>
          <div>
            <div className="font-bold text-white text-sm leading-tight">Rural Security</div>
            <div className="text-dashboard-muted text-xs">Intelligence Dashboard</div>
          </div>
        </div>
        <div className="mt-3 text-xs text-dashboard-muted bg-dashboard-dark/50 rounded px-2 py-1">
          🇳🇬 Nigeria Civilian Protection
        </div>
      </div>

      {/* Status Summary */}
      <div className="p-4 border-b border-dashboard-border">
        <div className="text-xs text-dashboard-muted uppercase font-semibold mb-3">Live Status</div>
        <div className="grid grid-cols-3 gap-2">
          <StatusBadge count={summary.communities.green} color="bg-green-900/50 text-green-400" label="Safe" />
          <StatusBadge count={summary.communities.yellow} color="bg-yellow-900/50 text-yellow-400" label="Alert" />
          <StatusBadge count={summary.communities.red} color="bg-red-900/50 text-red-400" label="Threat" />
        </div>
        <div className="mt-2 flex gap-2">
          <div className="flex-1 bg-blue-900/40 rounded p-2 text-center">
            <div className="text-blue-400 font-bold text-lg">{summary.incidents_24h}</div>
            <div className="text-xs text-dashboard-muted">24h Incidents</div>
          </div>
          <div className="flex-1 bg-orange-900/40 rounded p-2 text-center">
            <div className={`font-bold text-lg ${summary.active_alerts > 0 ? 'text-orange-400' : 'text-gray-500'}`}>
              {summary.active_alerts}
            </div>
            <div className="text-xs text-dashboard-muted">Active Alerts</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        <div className="text-xs text-dashboard-muted uppercase font-semibold px-2 mb-2">Navigation</div>
        {NAV_ITEMS.filter((item) => item.roles.includes(user?.role)).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-dashboard-muted hover:text-dashboard-text hover:bg-dashboard-border/50'
              }`
            }
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-dashboard-border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.full_name}</div>
            <div className={`text-xs ${ROLES[user?.role]?.color || 'text-gray-400'}`}>
              {ROLES[user?.role]?.label || user?.role}
            </div>
          </div>
        </div>
        <button
          onClick={() => logout()}
          className="w-full text-left text-xs text-dashboard-muted hover:text-red-400 px-2 py-1.5 rounded hover:bg-red-900/20 transition-colors"
        >
          🚪 Secure Logout
        </button>
      </div>
    </aside>
  );
}

function StatusBadge({ count, color, label }) {
  return (
    <div className={`rounded p-1.5 text-center ${color}`}>
      <div className="font-bold text-base">{count}</div>
      <div className="text-xs opacity-75">{label}</div>
    </div>
  );
}
