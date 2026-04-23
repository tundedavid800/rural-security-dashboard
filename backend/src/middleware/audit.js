const { query } = require('../config/database');
const logger = require('../utils/logger');

function auditLog(action, resourceType = null) {
  return async (req, res, next) => {
    const originalSend = res.json.bind(res);

    res.json = async (body) => {
      // Only log successful operations
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          const resourceId = req.params?.id || body?.id || body?.data?.id || null;
          await query(
            `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip_address, user_agent)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              req.user?.id || null,
              action,
              resourceType,
              resourceId,
              JSON.stringify({
                method: req.method,
                path: req.path,
                query: req.query,
                body_keys: Object.keys(req.body || {}),
              }),
              req.ip,
              req.headers['user-agent']?.substring(0, 500),
            ]
          );
        } catch (err) {
          logger.error('Audit log write failed:', err.message);
          // Never block the response due to audit failure
        }
      }
      return originalSend(body);
    };

    next();
  };
}

module.exports = { auditLog };
