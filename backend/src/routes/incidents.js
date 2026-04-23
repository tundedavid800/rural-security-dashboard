const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../middleware/audit');
const {
  createIncident, getIncidents, getIncident, verifyIncident, getIncidentStats,
} = require('../controllers/incidentController');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowed = ['.jpg', '.jpeg', '.png', '.mp4', '.mov', '.pdf'];
    if (!allowed.includes(ext)) return cb(new Error('File type not permitted'));
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 20) * 1024 * 1024 },
});

router.use(authenticate);

router.get('/stats', authorize('incidents:read'), getIncidentStats);
router.get('/', authorize('incidents:read'), getIncidents);
router.get('/:id', authorize('incidents:read'), getIncident);
router.post(
  '/',
  authorize('incidents:create'),
  upload.array('evidence', 5),
  auditLog('INCIDENT_CREATED', 'incident'),
  createIncident
);
router.patch('/:id/verify',
  authorize('incidents:verify'),
  auditLog('INCIDENT_VERIFIED', 'incident'),
  verifyIncident
);

module.exports = router;
