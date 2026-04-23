const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticator } = require('otplib');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { sendSMS } = require('../services/smsService');
const logger = require('../utils/logger');

// Store OTP codes in memory (use Redis in production)
const otpStore = new Map();

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await query(
      `SELECT id, full_name, email, phone, password_hash, role, is_active,
              two_factor_enabled, failed_login_attempts, locked_until, assigned_community_id
       FROM users WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    const user = result.rows[0];

    // Check account lock
    if (user?.locked_until && new Date(user.locked_until) > new Date()) {
      const minutes = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      return res.status(423).json({ error: `Account locked. Try again in ${minutes} minutes.` });
    }

    // Verify credentials
    const validPassword = user && await bcrypt.compare(password, user.password_hash);

    if (!user || !validPassword || !user.is_active) {
      // Increment failed attempts
      if (user) {
        const attempts = (user.failed_login_attempts || 0) + 1;
        const lockUntil = attempts >= 5 ? new Date(Date.now() + 30 * 60 * 1000) : null;
        await query(
          'UPDATE users SET failed_login_attempts = $1, locked_until = $2 WHERE id = $3',
          [attempts, lockUntil, user.id]
        );
      }
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Reset failed attempts
    await query('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1', [user.id]);

    // Handle 2FA
    if (user.two_factor_enabled) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const sessionId = uuidv4();
      otpStore.set(sessionId, {
        otp,
        userId: user.id,
        expires: Date.now() + 5 * 60 * 1000, // 5 minutes
      });

      // Send OTP via SMS
      await sendSMS(
        user.phone,
        `RURAL SECURITY ALERT SYSTEM\nYour verification code: ${otp}\nDo not share this code. Expires in 5 minutes.`
      );

      logger.info(`2FA OTP sent to user ${user.id}`);
      return res.json({
        requiresTwoFactor: true,
        sessionId,
        message: `Verification code sent to ${user.phone.replace(/(\d{3})\d{5}(\d{3})/, '$1*****$2')}`,
      });
    }

    // Issue JWT directly if 2FA disabled (admin setup only)
    const token = issueToken(user);
    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    logger.error('Login error:', err);
    return res.status(500).json({ error: 'Authentication service unavailable' });
  }
}

async function verifyTwoFactor(req, res) {
  const { sessionId, otp } = req.body;

  if (!sessionId || !otp) {
    return res.status(400).json({ error: 'Session ID and OTP are required' });
  }

  const stored = otpStore.get(sessionId);
  if (!stored || Date.now() > stored.expires) {
    otpStore.delete(sessionId);
    return res.status(401).json({ error: 'OTP expired or invalid. Please login again.' });
  }

  if (stored.otp !== otp.toString()) {
    return res.status(401).json({ error: 'Invalid verification code' });
  }

  otpStore.delete(sessionId);

  try {
    const result = await query(
      'SELECT id, full_name, email, phone, role, assigned_community_id FROM users WHERE id = $1',
      [stored.userId]
    );
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);
    const token = issueToken(user);

    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    logger.error('2FA verification error:', err);
    return res.status(500).json({ error: 'Verification failed' });
  }
}

async function getProfile(req, res) {
  try {
    const result = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.last_login,
              u.assigned_community_id, c.name as community_name
       FROM users u
       LEFT JOIN communities c ON c.id = u.assigned_community_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    return res.json(result.rows[0]);
  } catch (err) {
    logger.error('Get profile error:', err);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current and new password are required' });
  }

  if (newPassword.length < 10) {
    return res.status(400).json({ error: 'New password must be at least 10 characters' });
  }

  try {
    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

    const hash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    logger.error('Change password error:', err);
    return res.status(500).json({ error: 'Failed to update password' });
  }
}

function issueToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function sanitizeUser(user) {
  const { password_hash, two_factor_secret, ...safe } = user;
  return safe;
}

module.exports = { login, verifyTwoFactor, getProfile, changePassword };
