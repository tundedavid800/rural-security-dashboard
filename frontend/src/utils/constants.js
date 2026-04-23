export const THREAT_STATUS = {
  green: { label: 'SAFE', color: '#16a34a', bg: '#dcfce7', text: 'text-green-700', badge: 'bg-green-100 text-green-800' },
  yellow: { label: 'ALERT', color: '#ca8a04', bg: '#fef9c3', text: 'text-yellow-700', badge: 'bg-yellow-100 text-yellow-800' },
  red: { label: 'THREAT', color: '#dc2626', bg: '#fee2e2', text: 'text-red-700', badge: 'bg-red-100 text-red-800' },
};

export const INCIDENT_TYPES = {
  armed_attack: 'Armed Attack',
  armed_group_sighting: 'Armed Group Sighting',
  kidnapping: 'Kidnapping',
  cattle_rustling: 'Cattle Rustling',
  banditry: 'Banditry',
  suspicious_movement: 'Suspicious Movement',
  ied_found: 'IED Found',
  ambush: 'Ambush',
  village_raid: 'Village Raid',
  other: 'Other',
};

export const THREAT_LEVELS = {
  1: { label: 'Very Low', color: '#6b7280' },
  2: { label: 'Low', color: '#3b82f6' },
  3: { label: 'Medium', color: '#f59e0b' },
  4: { label: 'High', color: '#ef4444' },
  5: { label: 'Critical', color: '#7f1d1d' },
};

export const ROLES = {
  admin: { label: 'Administrator', color: 'text-purple-400' },
  security_commander: { label: 'Security Commander', color: 'text-blue-400' },
  army_liaison: { label: 'Army Liaison', color: 'text-green-300' },
  police_commander: { label: 'Police Commander', color: 'text-cyan-400' },
  dss_officer: { label: 'DSS Officer', color: 'text-indigo-400' },
  community_reporter: { label: 'Community Reporter', color: 'text-green-400' },
  medical_responder: { label: 'Medical Responder', color: 'text-pink-400' },
  school_safety_officer: { label: 'School Safety Officer', color: 'text-yellow-300' },
  observer: { label: 'Observer', color: 'text-gray-400' },
};

// Roles that can see classified route intelligence
export const CLASSIFIED_ROLES = ['admin', 'security_commander', 'army_liaison', 'police_commander', 'dss_officer'];

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const ALERT_STATUS = {
  sent: { label: 'Sent', color: 'text-blue-400', bg: 'bg-blue-900/30' },
  acknowledged: { label: 'Acknowledged', color: 'text-green-400', bg: 'bg-green-900/30' },
  escalated: { label: 'ESCALATED', color: 'text-orange-400', bg: 'bg-orange-900/30' },
  resolved: { label: 'Resolved', color: 'text-gray-400', bg: 'bg-gray-800' },
};

export const SESSION_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
export const API_BASE_URL = process.env.REACT_APP_API_URL || '';
