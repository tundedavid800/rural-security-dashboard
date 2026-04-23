import React, { useState } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import { useDashboard } from '../context/DashboardContext';
import PatternPanel from '../components/PatternAnalysis/PatternPanel';
import { INCIDENT_TYPES } from '../utils/constants';
import { formatNigeriaTime, formatPopulation } from '../utils/helpers';
import { toast } from 'react-toastify';

const STATES = ['All States', 'Borno', 'Kaduna', 'Niger', 'Zamfara', 'Katsina', 'Plateau', 'Sokoto', 'Kebbi'];

export default function ReportsPage() {
  const { incidents, communities, summary } = useDashboard();
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [to, setTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [state, setState] = useState('All States');
  const [generating, setGenerating] = useState(false);

  const filtered = incidents.filter((inc) => {
    const d = new Date(inc.incident_at);
    const fromD = new Date(from);
    const toD = new Date(to);
    toD.setDate(toD.getDate() + 1);
    if (d < fromD || d > toD) return false;
    if (state !== 'All States' && inc.state !== state) return false;
    return true;
  });

  const byType = filtered.reduce((acc, inc) => {
    acc[inc.incident_type] = (acc[inc.incident_type] || 0) + 1;
    return acc;
  }, {});

  const totalCasualties = filtered.reduce((s, i) => s + (i.casualties_reported || 0), 0);
  const highThreat = filtered.filter((i) => i.threat_level >= 4).length;

  async function handleGeneratePDF() {
    setGenerating(true);
    try {
      // In demo mode, show a toast
      await new Promise((r) => setTimeout(r, 1500));
      toast.info('PDF generation requires the backend server. In demo mode, data is shown in-browser.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-dashboard-dark">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                  📊 Intelligence Reports
                </h1>
                <p className="text-dashboard-muted mt-1">
                  Generate security analysis reports for government ministries and international organizations.
                </p>
              </div>
              <button
                onClick={handleGeneratePDF}
                disabled={generating}
                className="btn-primary flex items-center gap-2"
              >
                {generating ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Generating...</>
                ) : (
                  <>📄 Export PDF Report</>
                )}
              </button>
            </div>

            {/* Filters */}
            <div className="card p-4 flex items-end gap-4 flex-wrap">
              <div>
                <label className="text-xs text-dashboard-muted block mb-1">From Date</label>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-field w-44" />
              </div>
              <div>
                <label className="text-xs text-dashboard-muted block mb-1">To Date</label>
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-field w-44" />
              </div>
              <div>
                <label className="text-xs text-dashboard-muted block mb-1">State</label>
                <select value={state} onChange={(e) => setState(e.target.value)} className="input-field w-44">
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="text-sm text-dashboard-muted">
                <span className="text-white font-bold">{filtered.length}</span> incidents in period
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <SummaryCard label="Total Incidents" value={filtered.length} icon="📋" color="text-blue-400" />
              <SummaryCard label="High Threat (L4-5)" value={highThreat} icon="🔴" color="text-red-400" />
              <SummaryCard label="Total Casualties" value={totalCasualties} icon="🩸" color="text-orange-400" />
              <SummaryCard label="Communities Affected" value={new Set(filtered.map((i) => i.community_id)).size} icon="🏘️" color="text-yellow-400" />
            </div>

            {/* Two-column layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Incident Type Breakdown */}
              <div className="card p-5">
                <h2 className="font-bold text-white mb-4">Incident Type Breakdown</h2>
                <div className="space-y-3">
                  {Object.entries(byType)
                    .sort(([, a], [, b]) => b - a)
                    .map(([type, count]) => {
                      const pct = filtered.length > 0 ? Math.round((count / filtered.length) * 100) : 0;
                      return (
                        <div key={type}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-dashboard-muted">{INCIDENT_TYPES[type] || type}</span>
                            <span className="text-white font-medium">{count} ({pct}%)</span>
                          </div>
                          <div className="h-2 bg-dashboard-dark rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-red-600 to-orange-500 rounded-full transition-all duration-700"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  {Object.keys(byType).length === 0 && (
                    <p className="text-dashboard-muted text-sm text-center py-4">No incidents in selected period</p>
                  )}
                </div>
              </div>

              {/* Community Risk Table */}
              <div className="card p-5">
                <h2 className="font-bold text-white mb-4">Community Risk Assessment</h2>
                <div className="space-y-2">
                  {communities
                    .slice()
                    .sort((a, b) => (b.total_incidents || 0) - (a.total_incidents || 0))
                    .slice(0, 8)
                    .map((c) => (
                      <div key={c.id} className="flex items-center justify-between py-2 border-b border-dashboard-border/50 last:border-0">
                        <div>
                          <span className="text-white font-medium text-sm">{c.name}</span>
                          <span className="text-dashboard-muted text-xs ml-2">{c.state}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-dashboard-muted text-xs">{formatPopulation(c.population)}</span>
                          <div
                            className="px-2 py-0.5 rounded text-xs font-bold"
                            style={{
                              background: c.threat_status === 'red' ? '#7f1d1d40' : c.threat_status === 'yellow' ? '#78350f40' : '#14532d40',
                              color: c.threat_status === 'red' ? '#f87171' : c.threat_status === 'yellow' ? '#fbbf24' : '#4ade80',
                            }}
                          >
                            {c.total_incidents || 0} incidents
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Incident Timeline */}
            <div className="card p-5">
              <h2 className="font-bold text-white mb-4">Incident Timeline</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-dashboard-border">
                      {['Ref #', 'Community', 'Type', 'Level', 'Date/Time', 'Casualties', 'Ongoing', 'Verified'].map((h) => (
                        <th key={h} className="text-left py-2 px-3 text-xs text-dashboard-muted font-semibold uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 20).map((inc) => (
                      <tr key={inc.id} className="border-b border-dashboard-border/30 hover:bg-dashboard-border/20">
                        <td className="py-2 px-3 font-mono text-xs text-blue-300">{inc.reference_number}</td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-white">{inc.community_name}</div>
                          <div className="text-xs text-dashboard-muted">{inc.state}</div>
                        </td>
                        <td className="py-2 px-3 text-xs text-orange-300">{INCIDENT_TYPES[inc.incident_type]}</td>
                        <td className="py-2 px-3">
                          <span className={`font-bold ${inc.threat_level >= 4 ? 'text-red-400' : inc.threat_level >= 3 ? 'text-yellow-400' : 'text-blue-400'}`}>
                            L{inc.threat_level}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-xs text-dashboard-muted whitespace-nowrap">{formatNigeriaTime(inc.incident_at)}</td>
                        <td className="py-2 px-3 text-center">{inc.casualties_reported || 0}</td>
                        <td className="py-2 px-3 text-center">{inc.is_ongoing ? '🔴' : '—'}</td>
                        <td className="py-2 px-3 text-center">{inc.is_verified ? '✅' : '❌'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length > 20 && (
                  <p className="text-xs text-dashboard-muted text-center mt-3">
                    Showing 20 of {filtered.length} incidents. Export PDF for full report.
                  </p>
                )}
                {filtered.length === 0 && (
                  <p className="text-dashboard-muted text-center py-8">No incidents found for the selected period and filters.</p>
                )}
              </div>
            </div>

            {/* Pattern Analysis */}
            <div className="h-96">
              <PatternPanel />
            </div>

            {/* NDPR Compliance Notice */}
            <div className="card p-4 text-xs text-dashboard-muted border-blue-500/20">
              <div className="flex items-start gap-2">
                <span>🔒</span>
                <div>
                  <strong className="text-white">Data Protection Notice (NDPR Compliant):</strong> All data in this report is
                  classified as sensitive security information. Distribution is restricted to verified Nigerian law enforcement agencies,
                  accredited humanitarian organizations, and authorized government ministries. Do not share with unauthorized parties.
                  Personal data of victims is anonymized in accordance with the Nigerian Data Protection Regulation (NDPR) 2019.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon, color }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
      </div>
      <div className={`text-3xl font-bold ${color} mb-1`}>{value}</div>
      <div className="text-sm text-dashboard-muted">{label}</div>
    </div>
  );
}
