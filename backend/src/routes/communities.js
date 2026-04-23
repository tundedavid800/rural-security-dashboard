const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { auditLog } = require('../middleware/audit');
const {
  getCommunities, getCommunity, updateThreatStatus, createCommunity, getCommunityTimeline,
} = require('../controllers/communityController');

router.use(authenticate);

router.get('/', authorize('communities:read'), getCommunities);
router.get('/:id', authorize('communities:read'), getCommunity);
router.get('/:id/timeline', authorize('communities:read'), getCommunityTimeline);
router.post('/', authorize('communities:read'), auditLog('COMMUNITY_CREATED', 'community'), createCommunity);
router.patch('/:id/status',
  authorize('communities:update_status'),
  auditLog('STATUS_UPDATED', 'community'),
  updateThreatStatus
);

module.exports = router;
