import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDashboard } from '../../context/DashboardContext';
import { formatNigeriaTime } from '../../utils/helpers';

export default function Header() {
  const { user, logout } = useAuth();
  const { summary, alerts, lastUpdate } = useDashboard();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showAlertBell, setShowAlertBell] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const unread = alerts.filter((a) => a.status === 'sent' || a.status === 'escalated');
    if (unread.length > 0) setShowAlertBell(true);
  }, [alerts]);

  const activeAlerts = alerts.filter((a) => ['sent', 'escalated'].includes(a.status));
  const hasEscalated = alerts.some((a) => a.status === 'escalated');

  return (
    <header className="h-14 bg-dashboard-panel border-b border-dashboard-border flex items-center justify-between px-4 flex-shrink-0">
      {/* Left: System Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="pulse-dot bg-green-500 text-green-500" />
          <span className="text-xs text-dashboard-muted">System Online</span>
        </div>
        <div className="hidden md:flex items-center gap-1 text-xs text-dashboard-muted">
          <span>🇳🇬</span>
          <span>{currentTime.toLocaleString('en-NG', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</span>
          <span className="text-dashboard-border">|</span>
          <span>WAT</span>
        </div>
        <div className="hidden lg:block text-xs text-dashboard-muted">
          Last update: {formatNigeriaTime(lastUpdate.toISOString())}
        </div>
      </div>

      {/* Center: Emergency Banner */}
      {summary.red_communities > 0 && (
        <div className="flex items-center gap-2 bg-red-900/40 border border-red-500/50 rounded-lg px-3 py-1">
          <span className="pulse-dot bg-red-500 text-red-500" />
          <span className="text-red-400 text-xs font-bold uppercase tracking-wider">
            {summary.red_communities} Active Threat Zone{summary.red_communities > 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        {/* Alert Bell */}
        <div className="relative">
          <button
            className="relative p-2 rounded-lg hover:bg-dashboard-border/50 transition-colors"
            title={`${activeAlerts.length} active alerts`}
          >
            <span className={`text-lg ${hasEscalated ? 'animate-bounce' : ''}`}>🔔</span>
            {activeAlerts.length > 0 && (
              <span className={`absolute -top-1 -right-1 min-w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold text-white px-1 ${hasEscalated ? 'bg-orange-500' : 'bg-red-600'}`}>
                {activeAlerts.length}
              </span>
            )}
          </button>
        </div>

        {/* Report Incident Quick Action */}
        {(user?.role === 'admin' || user?.role === 'security_commander' || user?.role === 'community_reporter') && (
          <Link
            to="/report"
            className="hidden sm:flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
          >
            <span>⚠️</span>
            <span>Report Incident</span>
          </Link>
        )}

        {/* User quick info */}
        <div className="hidden md:flex items-center gap-2 text-xs text-dashboard-muted">
          <span>👤</span>
          <span className="text-white font-medium">{user?.full_name?.split(' ')[0]}</span>
          <span className="text-dashboard-border">|</span>
          <button onClick={() => logout()} className="hover:text-red-400 transition-colors">Logout</button>
        </div>
      </div>
    </header>
  );
}
