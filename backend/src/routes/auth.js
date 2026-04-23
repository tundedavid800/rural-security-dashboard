const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');
const { login, verifyTwoFactor, getProfile, changePassword } = require('../controllers/authController');

router.post('/login', auditLog('LOGIN_ATTEMPT', 'user'), login);
router.post('/verify-2fa', auditLog('2FA_VERIFY', 'user'), verifyTwoFactor);
router.get('/profile', authenticate, getProfile);
router.put('/change-password', authenticate, auditLog('PASSWORD_CHANGE', 'user'), changePassword);
router.post('/logout', authenticate, auditLog('LOGOUT', 'user'), (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
