import React from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { useAuth } from '../../context/AuthContext';
import { ALERT_STATUS, INCIDENT_TYPES } from '../../utils/constants';
import { formatTimeAgo } from '../../utils/helpers';
import { toast } from 'react-toastify';

const ESCALATION_LABELS = {
  '1_community': 'Community Level',
  '2_police': 'Police Notified',
  '3_army': 'Army Notified',
  '4_dss': 'DSS Notified',
  '5_federal': 'Federal Level',
};

export default function AlertPanel() {
  const { alerts, acknowledgeAlert } = useDashboard();
  const { isAuthorized } = useAuth();

  const activeAlerts = alerts.filter((a) => ['sent', 'escalated'].includes(a.status));
  const recentAlerts = alerts.slice(0, 8);

  function handleAcknowledge(alertId, communityName) {
    if (isAuthorized('admin', 'security_commander')) {
      acknowledgeAlert(alertId);
      toast.success(`Alert for ${communityName} acknowledged. Escalation halted.`);
    }
  }

  return (
    <div className="card flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-dashboard-border flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="font-bold text-white flex items-center gap-2">
            🚨 Alert Dispatch Log
          </h2>
          <p className="text-xs text-dashboard-muted mt-0.5">SMS + WhatsApp notifications sent</p>
        </div>
        {activeAlerts.length > 0 && (
          <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
            {activeAlerts.length} ACTIVE
          </span>
        )}
      </div>

      {/* Alert List */}
      <div className="flex-1 overflow-y-auto divide-y divide-dashboard-border/50">
        {recentAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 text-dashboard-muted text-sm">
            <span className="text-2xl mb-1">✅</span>
            No alerts dispatched
          </div>
        ) : (
          recentAlerts.map((alert) => {
            const statusCfg = ALERT_STATUS[alert.status] || ALERT_STATUS.sent;
            const isEscalated = alert.status === 'escalated';

            return (
              <div
                key={alert.id}
                className={`p-3 ${isEscalated ? 'bg-orange-900/10 border-l-2 border-orange-500' : ''}`}
              >
                {/* Alert header */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <span className="font-semibold text-white text-sm">{alert.community_name}</span>
                    <span className="text-dashboard-muted text-xs"> · {alert.state}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded flex-shrink-0 ${statusCfg.bg} ${statusCfg.color}`}>
                    {statusCfg.label}
                  </span>
                </div>

                {/* Incident type + time */}
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-orange-300">
                    {INCIDENT_TYPES[alert.incident_type] || alert.incident_type}
                  </span>
                  <span className="text-dashboard-muted">{formatTimeAgo(alert.sent_at)}</span>
                </div>

                {/* Delivery stats */}
                <div className="flex gap-3 text-xs text-dashboard-muted mb-2">
                  <span>📱 {alert.sms_count} SMS sent</span>
                  <span>💬 {alert.whatsapp_count} WhatsApp</span>
                </div>

                {/* Escalation level */}
                <div className={`text-xs px-2 py-0.5 rounded inline-block mb-2 ${isEscalated ? 'bg-orange-900/40 text-orange-300' : 'bg-dashboard-dark text-dashboard-muted'}`}>
                  {isEscalated && '⬆️ '}{ESCALATION_LABELS[alert.escalation_level] || alert.escalation_level}
                </div>

                {/* Acknowledge button */}
                {['sent', 'escalated'].includes(alert.status) && isAuthorized('admin', 'security_commander') && (
                  <button
                    onClick={() => handleAcknowledge(alert.id, alert.community_name)}
                    className="w-full mt-1 py-1.5 text-xs font-semibold rounded bg-green-900/40 text-green-400 hover:bg-green-800/50 border border-green-500/30 transition-colors"
                  >
                    ✓ Acknowledge & Stop Escalation
                  </button>
                )}

                {alert.status === 'acknowledged' && alert.acknowledged_at && (
                  <div className="text-xs text-green-500 mt-1">
                    ✅ Acknowledged {formatTimeAgo(alert.acknowledged_at)}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer: Notification channels */}
      <div className="p-3 border-t border-dashboard-border flex-shrink-0">
        <div className="text-xs text-dashboard-muted mb-2 font-medium">Active Notification Channels:</div>
        <div className="flex gap-2 flex-wrap">
          {[
            { icon: '📱', label: 'SMS (Termii)', active: true },
            { icon: '💬', label: 'WhatsApp', active: true },
            { icon: '🪖', label: 'Nigerian Army', active: true },
            { icon: '👮', label: 'Police', active: true },
            { icon: '🏛️', label: 'DSS', active: true },
          ].map((ch) => (
            <div
              key={ch.label}
              className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded ${ch.active ? 'bg-green-900/30 text-green-400' : 'bg-dashboard-dark text-dashboard-muted'}`}
            >
              <span>{ch.icon}</span>
              <span>{ch.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
