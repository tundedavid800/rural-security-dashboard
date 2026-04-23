const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authenticate socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: user=${socket.userId} role=${socket.userRole}`);

    // Join role-based rooms
    socket.join(`role:${socket.userRole}`);
    socket.join(`user:${socket.userId}`);

    socket.on('join_community', (communityId) => {
      socket.join(`community:${communityId}`);
    });

    socket.on('leave_community', (communityId) => {
      socket.leave(`community:${communityId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: user=${socket.userId}`);
    });
  });

  logger.info('Socket.io initialized');
  return io;
}

function emitNewIncident(incident) {
  if (!io) return;
  io.emit('incident:new', {
    id: incident.id,
    reference_number: incident.reference_number,
    community_id: incident.community_id,
    incident_type: incident.incident_type,
    threat_level: incident.threat_level,
    is_ongoing: incident.is_ongoing,
    latitude: incident.latitude,
    longitude: incident.longitude,
    incident_at: incident.incident_at,
  });
}

function emitStatusChange(data) {
  if (!io) return;
  io.emit('community:status_change', {
    communityId: data.community.id,
    communityName: data.community.name,
    newStatus: data.community.threat_status,
    updatedBy: data.updatedBy,
    timestamp: new Date().toISOString(),
  });
}

function emitAlert(alert) {
  if (!io) return;
  io.emit('alert:new', alert);
}

function emitAlertAcknowledged(alertId, acknowledgedBy) {
  if (!io) return;
  io.emit('alert:acknowledged', { alertId, acknowledgedBy, timestamp: new Date().toISOString() });
}

function getIO() { return io; }

module.exports = { initSocket, emitNewIncident, emitStatusChange, emitAlert, emitAlertAcknowledged, getIO };
