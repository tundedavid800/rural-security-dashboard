import React, { useState } from 'react';
import { useDashboard } from '../../context/DashboardContext';
import { LEVEL_LABELS, ROLE_CATEGORY_ICONS } from '../../data/sampleRecipients';
import { useAuth } from '../../context/AuthContext';

export default function RecipientRegistry() {
  const { recipients } = useDashboard();
  const { isAuthorized } = useAuth();
  const [activeLevel, setActiveLevel] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = recipients.filter((r) => {
    if (activeLevel !== 'all' && String(r.alert_level) !== activeLevel) return false;
    if (search) {
      const s = search.toLowerCase();
      return r.name?.toLowerCase().includes(s) ||
             r.organization?.toLowerCase().includes(s) ||
             r.state?.toLowerCase().includes(s);
    }
    return true;
  });

  const byLevel = [1, 2, 3, 4].reduce((acc, l) => {
    acc[l] = recipients.filter((r) => r.alert_level === l);
    return acc;
  }, {});

  if (!isAuthorized('admin', 'security_commander')) {
    return (
      <div className="card p-8 text-center">
        <div className="text-5xl mb-3">🔒</div>
        <h3 className="text-white font-bold text-lg mb-2">Access Restricted</h3>
        <p className="text-dashboard-muted text-sm">Recipient registry is restricted to administrators and security commanders.</p>
      </div>
    );
  }

  return (
    <div className="card h-full flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-dashboard-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              📋 Notification Recipient Registry
            </h2>
            <p className="text-sm text-dashboard-muted mt-1">
              {recipients.length} registered contacts across all 4 alert levels
            </p>
          </div>
          <div className="text-sm text-green-400 flex items-center gap-2">
            <span className="pulse-dot bg-green-500 text-green-500" />
            {recipients.filter((r) => r.is_active).length} Active
          </div>
        </div>

        {/* Level summary badges */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          {[1, 2, 3, 4].map((l) => {
            const cfg = LEVEL_LABELS[l];
            return (
              <button
                key={l}
                onClick={() => setActiveLevel(activeLevel === String(l) ? 'all' : String(l))}
                className={`rounded-xl p-3 text-left border transition-all ${
                  activeLevel === String(l) ? `${cfg.bg} border-white/20 ring-1 ring-white/20` : 'border-dashboard-border bg-dashboard-dark hover:border-dashboard-muted/50'
                }`}
              >
                <div className={`font-bold text-lg ${cfg.color}`}>{byLevel[l].length}</div>
                <div className="text-xs text-white font-medium mt-0.5 leading-tight">{cfg.label}</div>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field"
          placeholder="Search by name, organization, or state..."
        />
      </div>

      {/* Recipients list */}
      <div className="flex-1 overflow-y-auto">
        {[1, 2, 3, 4].filter((l) => activeLevel === 'all' || String(l) === activeLevel).map((level) => {
          const levelRecipients = filtered.filter((r) => r.alert_level === level);
          if (levelRecipients.length === 0) return null;
          const cfg = LEVEL_LABELS[level];

          return (
            <div key={level}>
              {/* Level header */}
              <div className={`px-5 py-3 border-b border-dashboard-border flex items-center justify-between ${cfg.bg} sticky top-0 z-10`}>
                <div>
                  <span className={`font-bold text-sm ${cfg.color}`}>{cfg.label}</span>
                  <span className="text-dashboard-muted text-xs ml-2">— {cfg.description}</span>
                </div>
                <span className={`text-xs font-bold ${cfg.color}`}>{levelRecipients.length} contacts</span>
              </div>

              {/* Recipients */}
              {levelRecipients.map((recipient) => {
                const isExpanded = expandedId === recipient.id;
                const icon = ROLE_CATEGORY_ICONS[recipient.role_category] || '👤';

                return (
                  <div
                    key={recipient.id}
                    className="border-b border-dashboard-border/50 last:border-0"
                  >
                    <button
                      className="w-full flex items-center justify-between px-5 py-3 hover:bg-dashboard-border/20 text-left transition-colors"
                      onClick={() => setExpandedId(isExpanded ? null : recipient.id)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl flex-shrink-0">{icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-white font-medium text-sm">{recipient.name}</span>
                            {!recipient.is_active && (
                              <span className="text-xs text-red-400 bg-red-900/30 px-1.5 py-0.5 rounded">Inactive</span>
                            )}
                          </div>
                          <div className="text-dashboard-muted text-xs truncate">
                            {recipient.title && `${recipient.title} · `}{recipient.organization}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                        {recipient.state && (
                          <span className="text-xs text-dashboard-muted hidden sm:block">{recipient.state}</span>
                        )}
                        <div className="flex gap-1">
                          {recipient.phone && <span className="text-xs bg-green-900/30 text-green-400 px-1.5 py-0.5 rounded">📱</span>}
                          {recipient.whatsapp_number && <span className="text-xs bg-blue-900/30 text-blue-400 px-1.5 py-0.5 rounded">💬</span>}
                          {recipient.email && <span className="text-xs bg-purple-900/30 text-purple-400 px-1.5 py-0.5 rounded">✉️</span>}
                        </div>
                        <span className="text-dashboard-muted text-xs">{isExpanded ? '▲' : '▼'}</span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-4 border-t border-dashboard-border/30 pt-3 bg-dashboard-dark/30">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                          {recipient.phone && <ContactRow icon="📱" label="Primary Phone" value={recipient.phone} href={`tel:${recipient.phone}`} />}
                          {recipient.secondary_phone && <ContactRow icon="📞" label="Secondary" value={recipient.secondary_phone} href={`tel:${recipient.secondary_phone}`} />}
                          {recipient.whatsapp_number && <ContactRow icon="💬" label="WhatsApp" value={recipient.whatsapp_number} />}
                          {recipient.email && <ContactRow icon="✉️" label="Email" value={recipient.email} href={`mailto:${recipient.email}`} className="col-span-2" />}
                          {recipient.lga && <ContactRow icon="📍" label="LGA" value={recipient.lga} />}
                          {recipient.state && <ContactRow icon="🗺️" label="State" value={recipient.state} />}
                          <ContactRow icon="📬" label="Preferred Contact" value={recipient.preferred_contact || 'SMS'} className="capitalize" />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-dashboard-muted">
            <span className="text-4xl mb-3">🔍</span>
            <p>No recipients match your search.</p>
          </div>
        )}
      </div>

      {/* NDPR footer */}
      <div className="p-3 border-t border-dashboard-border text-xs text-dashboard-muted/60 text-center">
        🔒 Recipient data is confidential — NDPR compliant · Only share with authorized personnel
      </div>
    </div>
  );
}

function ContactRow({ icon, label, value, href, className = '' }) {
  return (
    <div className={`flex gap-2 items-start ${className}`}>
      <span className="flex-shrink-0">{icon}</span>
      <span className="text-dashboard-muted">{label}:</span>
      {href ? (
        <a href={href} className="text-blue-300 hover:underline font-mono break-all">{value}</a>
      ) : (
        <span className="text-white break-all">{value}</span>
      )}
    </div>
  );
}
