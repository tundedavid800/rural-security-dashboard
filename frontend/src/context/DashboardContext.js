import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  SAMPLE_COMMUNITIES, SAMPLE_INCIDENTS, SAMPLE_ALERTS,
  SAMPLE_DASHBOARD_SUMMARY, SAMPLE_STATS, SAMPLE_THREAT_ROUTES,
} from '../data/sampleData';
import { SAMPLE_HOSPITALS } from '../data/sampleHospitals';
import { SAMPLE_SCHOOLS } from '../data/sampleSchools';
import { SAMPLE_RECIPIENTS } from '../data/sampleRecipients';
import { getCommunitiesInCascade } from '../utils/geoUtils';

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const [communities, setCommunities] = useState(SAMPLE_COMMUNITIES);
  const [incidents, setIncidents] = useState(SAMPLE_INCIDENTS);
  const [alerts, setAlerts] = useState(SAMPLE_ALERTS);
  const [summary, setSummary] = useState(SAMPLE_DASHBOARD_SUMMARY);
  const [stats, setStats] = useState(SAMPLE_STATS);
  const [threatRoutes] = useState(SAMPLE_THREAT_ROUTES);
  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  // Upgrades 5–9
  const [hospitals] = useState(SAMPLE_HOSPITALS);
  const [schools] = useState(SAMPLE_SCHOOLS);
  const [recipients] = useState(SAMPLE_RECIPIENTS);
  const [cascadeData, setCascadeData] = useState(null); // {attackIncident, affectedCommunities}
  const [activeIncidentForRoutes, setActiveIncidentForRoutes] = useState(null);

  // Simulate live incident feed — adds a new incident periodically
  useEffect(() => {
    const timer = setInterval(() => {
      setLastUpdate(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const filteredCommunities = communities.filter((c) => {
    if (activeFilter === 'all') return true;
    return c.threat_status === activeFilter;
  });

  const addIncident = useCallback((incident) => {
    setIncidents((prev) => [incident, ...prev.slice(0, 99)]);
    setCommunities((prev) => prev.map((c) => {
      if (c.id !== incident.community_id) return c;
      const newStatus = incident.threat_level >= 4 ? 'red' : incident.threat_level >= 2 ? 'yellow' : c.threat_status;
      return { ...c, threat_status: newStatus, last_incident_at: incident.incident_at };
    }));
    setSummary((prev) => ({ ...prev, incidents_24h: prev.incidents_24h + 1 }));

    // Compute cascade data for the new incident (Upgrade 8)
    const attackComm = SAMPLE_COMMUNITIES.find((c) => c.id === incident.community_id);
    if (attackComm) {
      const affected = getCommunitiesInCascade(
        SAMPLE_COMMUNITIES.filter((c) => c.id !== incident.community_id),
        attackComm.latitude, attackComm.longitude
      );
      setCascadeData({ attackIncident: incident, attackCommunity: attackComm, affectedCommunities: affected });
    }

    // Auto-select incident for route analysis
    if (incident.threat_level >= 3) setActiveIncidentForRoutes(incident);
  }, []);

  const updateCommunityStatus = useCallback((communityId, newStatus) => {
    setCommunities((prev) => prev.map((c) =>
      c.id === communityId ? { ...c, threat_status: newStatus } : c
    ));
  }, []);

  const acknowledgeAlert = useCallback((alertId) => {
    setAlerts((prev) => prev.map((a) =>
      a.id === alertId ? { ...a, status: 'acknowledged', acknowledged_at: new Date().toISOString() } : a
    ));
    setSummary((prev) => ({ ...prev, active_alerts: Math.max(0, prev.active_alerts - 1) }));
  }, []);

  return (
    <DashboardContext.Provider value={{
      communities, setCommunities,
      filteredCommunities,
      incidents, setIncidents,
      alerts, setAlerts,
      summary, stats, threatRoutes,
      selectedCommunity, setSelectedCommunity,
      activeFilter, setActiveFilter,
      loading, lastUpdate,
      addIncident, updateCommunityStatus, acknowledgeAlert,
      // Upgrades 5–9
      hospitals, schools, recipients,
      cascadeData, setCascadeData,
      activeIncidentForRoutes, setActiveIncidentForRoutes,
    }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
}
