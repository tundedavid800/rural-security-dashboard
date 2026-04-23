import React, { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line,
  CartesianGrid, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { useDashboard } from '../../context/DashboardContext';
import { INCIDENT_TYPES, DAY_LABELS } from '../../utils/constants';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-dashboard-panel border border-dashboard-border rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-white font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name || 'Count'}: {p.value}</p>
      ))}
    </div>
  );
};

export default function PatternPanel() {
  const { stats } = useDashboard();
  const [activeTab, setActiveTab] = useState('hourly');

  const hourlyData = stats.byHour.map((d) => ({
    hour: `${String(d.hour).padStart(2, '0')}:00`,
    count: parseInt(d.count),
    isNight: d.hour >= 20 || d.hour <= 5,
  }));

  const dayData = stats.byDayOfWeek.map((d) => ({
    day: DAY_LABELS[d.dow] || d.dow,
    count: parseInt(d.count),
  }));

  const monthData = [...stats.byMonth].reverse().map((d) => ({
    month: d.month.substring(5),
    year: d.month.substring(0, 4),
    count: parseInt(d.count),
    label: d.month,
  }));

  const typeData = stats.byType.map((d) => ({
    name: INCIDENT_TYPES[d.incident_type] || d.incident_type,
    count: parseInt(d.count),
  }));

  const peakHour = hourlyData.reduce((a, b) => a.count > b.count ? a : b, { count: 0 });
  const peakDay = dayData.reduce((a, b) => a.count > b.count ? a : b, { count: 0 });
  const topType = typeData[0];

  const tabs = [
    { key: 'hourly', label: 'By Hour' },
    { key: 'daily', label: 'By Day' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'type', label: 'By Type' },
  ];

  return (
    <div className="card flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-dashboard-border flex-shrink-0">
        <h2 className="font-bold text-white flex items-center gap-2">
          📊 Pattern Analysis & Intelligence
        </h2>
        <p className="text-xs text-dashboard-muted mt-1">Attack frequency trends and seasonal patterns</p>
      </div>

      {/* Key Insights */}
      <div className="px-4 py-3 border-b border-dashboard-border flex-shrink-0">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <InsightCard
            label="Peak Attack Hour"
            value={peakHour.hour}
            sub="Most dangerous window"
            color="text-red-400"
            bg="bg-red-900/20"
          />
          <InsightCard
            label="High-Risk Day"
            value={peakDay.day}
            sub={`${peakDay.count} incidents avg`}
            color="text-orange-400"
            bg="bg-orange-900/20"
          />
          <InsightCard
            label="Top Incident Type"
            value={topType?.name?.split(' ')[0] || 'N/A'}
            sub={`${topType?.count || 0} recorded`}
            color="text-yellow-400"
            bg="bg-yellow-900/20"
          />
        </div>
      </div>

      {/* Tab Nav */}
      <div className="px-4 py-2 border-b border-dashboard-border flex gap-1 flex-shrink-0">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              activeTab === t.key ? 'bg-blue-600 text-white' : 'text-dashboard-muted hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="flex-1 p-4 min-h-0">
        {activeTab === 'hourly' && (
          <div className="h-full">
            <p className="text-xs text-dashboard-muted mb-2">
              ⚠️ Night hours (20:00–05:00) are highest-risk. Community curfews recommended.
            </p>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={hourlyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="hour" tick={{ fill: '#94a3b8', fontSize: 9 }} interval={3} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Incidents" radius={[2, 2, 0, 0]}>
                  {hourlyData.map((entry, i) => (
                    <Cell key={i} fill={entry.isNight ? '#dc2626' : '#3b82f6'} opacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex gap-4 justify-center text-xs text-dashboard-muted mt-1">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-600 inline-block"/>Night Risk</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-600 inline-block"/>Day</span>
            </div>
          </div>
        )}

        {activeTab === 'daily' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dayData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Incidents" fill="#f97316" radius={[3, 3, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {activeTab === 'monthly' && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone" dataKey="count" name="Incidents"
                stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 4 }}
                activeDot={{ r: 6, fill: '#ef4444' }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}

        {activeTab === 'type' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={typeData} layout="vertical" margin={{ top: 4, right: 20, left: 80, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} width={80} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Incidents" radius={[0, 3, 3, 0]}>
                {typeData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

function InsightCard({ label, value, sub, color, bg }) {
  return (
    <div className={`${bg} border border-dashboard-border rounded-lg p-2.5`}>
      <div className="text-dashboard-muted mb-1">{label}</div>
      <div className={`font-bold text-sm ${color}`}>{value}</div>
      <div className="text-dashboard-muted text-xs mt-0.5">{sub}</div>
    </div>
  );
}
