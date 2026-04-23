import { formatDistanceToNow, format } from 'date-fns';
import { THREAT_STATUS, INCIDENT_TYPES, THREAT_LEVELS } from './constants';

export function formatTimeAgo(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return 'N/A';
  }
}

export function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    return format(new Date(dateStr), 'dd MMM yyyy, HH:mm');
  } catch {
    return 'N/A';
  }
}

export function formatNigeriaTime(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    return new Date(dateStr).toLocaleString('en-NG', {
      timeZone: 'Africa/Lagos',
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return 'N/A';
  }
}

export function getThreatConfig(status) {
  return THREAT_STATUS[status] || THREAT_STATUS.green;
}

export function getIncidentTypeLabel(type) {
  return INCIDENT_TYPES[type] || type;
}

export function getThreatLevelConfig(level) {
  return THREAT_LEVELS[level] || THREAT_LEVELS[3];
}

export function formatPopulation(n) {
  if (!n) return 'Unknown';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
  return n.toLocaleString();
}

export function getMarkerIcon(status, isOngoing = false) {
  const colors = { green: '#16a34a', yellow: '#ca8a04', red: '#dc2626' };
  const color = colors[status] || colors.green;
  const pulse = isOngoing ? `
    <circle cx="16" cy="16" r="14" fill="${color}" opacity="0.2">
      <animate attributeName="r" from="14" to="20" dur="1.5s" repeatCount="indefinite"/>
      <animate attributeName="opacity" from="0.3" to="0" dur="1.5s" repeatCount="indefinite"/>
    </circle>` : '';

  const svg = `<svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
    ${pulse}
    <path d="M16 2C9.4 2 4 7.4 4 14c0 9 12 24 12 24s12-15 12-24C28 7.4 22.6 2 16 2z"
          fill="${color}" stroke="white" stroke-width="2"/>
    <circle cx="16" cy="14" r="5" fill="white"/>
  </svg>`;

  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function truncate(str, len = 80) {
  if (!str) return '';
  return str.length > len ? `${str.substring(0, len)}...` : str;
}

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}
