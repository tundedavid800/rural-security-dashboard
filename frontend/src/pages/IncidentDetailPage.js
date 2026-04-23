import React, { useState } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
import CoordinateBroadcast from '../components/Alerts/CoordinateBroadcast';
import HospitalAlert from '../components/Hospital/HospitalAlert';
import SchoolAlert from '../components/School/SchoolAlert';
import CascadeTimeline from '../components/Cascade/CascadeTimeline';
import FleeingRoutePanel from '../components/RouteIntel/FleeingRoutePanel';
import { INCIDENT_TYPES, THREAT_LEVELS, CLASSIFIED_ROLES } from '../utils/constants';
import { formatNigeriaTime, formatTimeAgo } from '../utils/helpers';

const TABS = ['Coordinates', 'Hospitals', 'Schools', 'Cascade', 'Routes'];

export default function IncidentDetailPage() {
  const { incidents, activeIncidentForRoutes, setActiveIncidentForRoutes } = useDashboard();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Coordinates');
  const isClassified = CLASSIFIED_ROLES.includes(user?.role);

  const visibleTabs = isClassified ? TABS : TABS.filter((t) => t !== 'Routes');

  const selectedIncident = activeIncidentForRoutes || incidents[0];

  return (
    <div className="flex h-screen overflow-hidden bg-dashboard-dark">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <div className="flex-1 flex gap-4 p-4 overflow-hidden min-h-0">

          {/* LEFT: Incident selector */}
          <div className="w-80 flex-shrink-0 flex flex-col gap-3 overflow-hidden">
            <div className="card p-3 flex-shrink-0">
              <h2 className="font-bold text-white text-sm mb-2">Select Incident</h2>
              <p className="text-xs text-dashboard-muted">Choose an incident to view its full intelligence</p>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {incidents.map((inc) => {
                const isSelected = selectedIncident?.id === inc.id;
                const levelColors = { 5: 'border-red-600', 4: 'border-orange-500', 3: 'border-yellow-500', 2: 'border-blue-500', 1: 'border-gray-600' };
                return (
                  <button
                    key={inc.id}
                    onClick={() => setActiveIncidentForRoutes(inc)}
                    className={`w-full text-left card p-3 transition-all ${isSelected ? 'border-blue-500 bg-blue-900/10' : `hover:border-dashboard-muted/50 ${levelColors[inc.threat_level] || 'border-dashboard-border'}`}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-white font-medium text-sm">{inc.community_name}</span>
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${inc.threat_level >= 4 ? 'bg-red-900/50 text-red-300' : 'bg-yellow-900/50 text-yellow-300'}`}>
                        L{inc.threat_level}
                      </span>
                    </div>
                    <div className="text-xs text-orange-300">{INCIDENT_TYPES[inc.incident_type]}</div>
                    <div className="text-xs text-dashboard-muted mt-1 flex items-center justify-between">
                      <span>{formatTimeAgo(inc.incident_at)}</span>
                      {inc.is_ongoing && <span className="text-red-400 flex items-center gap-1"><span className="pulse-dot bg-red-500 text-red-500" />Live</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Tabbed detail panels */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Incident Header */}
            {selectedIncident && (
              <div className="card p-4 mb-4 flex-shrink-0 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-xl font-bold text-white">{selectedIncident.community_name}</h1>
                    {selectedIncident.is_ongoing && (
                      <span className="flex items-center gap-1 text-xs bg-red-900/50 text-red-300 px-2 py-0.5 rounded-full font-bold">
                        <span className="pulse-dot bg-red-500 text-red-500" /> ONGOING
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-dashboard-muted mt-1">
                    <span className="text-orange-300">{INCIDENT_TYPES[selectedIncident.incident_type]}</span>
                    <span className="mx-2">·</span>
                    <span>{selectedIncident.reference_number}</span>
                    <span className="mx-2">·</span>
                    <span>{formatNigeriaTime(selectedIncident.incident_at)}</span>
                  </div>
                </div>
                <div className={`px-4 py-2 rounded-lg text-sm font-bold ${selectedIncident.threat_level >= 4 ? 'bg-red-900/50 text-red-300 border border-red-500/40' : selectedIncident.threat_level >= 3 ? 'bg-yellow-900/40 text-yellow-300 border border-yellow-500/30' : 'bg-blue-900/40 text-blue-300 border border-blue-500/30'}`}>
                  Level {selectedIncident.threat_level} — {THREAT_LEVELS[selectedIncident.threat_level]?.label}
                </div>
              </div>
            )}

            {/* Tab navigation */}
            <div className="flex gap-1 card p-1 mb-4 flex-shrink-0">
              {visibleTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2 rounded text-xs font-medium transition-colors ${
                    activeTab === tab
                      ? tab === 'Routes' ? 'bg-red-700 text-white' : 'bg-blue-600 text-white'
                      : 'text-dashboard-muted hover:text-white'
                  }`}
                >
                  {tab === 'Coordinates' && '📡 '}
                  {tab === 'Hospitals' && '🏥 '}
                  {tab === 'Schools' && '🏫 '}
                  {tab === 'Cascade' && '🔄 '}
                  {tab === 'Routes' && '🔒 '}
                  {tab}
                  {tab === 'Routes' && isClassified && <span className="ml-1 text-red-300 opacity-70">CLASSIFIED</span>}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === 'Coordinates' && <CoordinateBroadcast incident={selectedIncident} />}
              {activeTab === 'Hospitals' && <HospitalAlert incident={selectedIncident} />}
              {activeTab === 'Schools' && <SchoolAlert incident={selectedIncident} />}
              {activeTab === 'Cascade' && <CascadeTimeline incident={selectedIncident} />}
              {activeTab === 'Routes' && isClassified && <FleeingRoutePanel incident={selectedIncident} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
