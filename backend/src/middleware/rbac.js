const ROLE_HIERARCHY = {
  admin: 4,
  security_commander: 3,
  community_reporter: 2,
  observer: 1,
};

const PERMISSIONS = {
  admin: ['*'],
  security_commander: [
    'incidents:read', 'incidents:create', 'incidents:update', 'incidents:verify',
    'communities:read', 'communities:update_status',
    'alerts:read', 'alerts:create', 'alerts:acknowledge',
    'reports:read', 'reports:generate',
    'dashboard:read',
  ],
  community_reporter: [
    'incidents:create', 'incidents:read_own',
    'communities:read',
    'alerts:read',
    'dashboard:read',
  ],
  observer: [
    'incidents:read', 'communities:read', 'alerts:read', 'dashboard:read',
  ],
};

function authorize(...requiredPermissions) {
  return (req, res, next) => {
    const userRole = req.user?.role;
    if (!userRole) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Admin has all permissions
    if (userRole === 'admin') return next();

    const userPermissions = PERMISSIONS[userRole] || [];
    const hasAll = requiredPermissions.every((perm) => userPermissions.includes(perm));

    if (!hasAll) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: requiredPermissions,
        role: userRole,
      });
    }
    next();
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: `Access restricted to: ${roles.join(', ')}` });
    }
    next();
  };
}

module.exports = { authorize, requireRole, PERMISSIONS, ROLE_HIERARCHY };
