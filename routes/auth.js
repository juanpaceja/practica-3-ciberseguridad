const express = require('express');
const router = express.Router();
const https = require('https');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const { getDb } = require('../database/db');

// Verify reCAPTCHA v3 token with Google's API
function verifyRecaptcha(token) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return Promise.resolve(true); // skip when not configured

  return new Promise((resolve) => {
    const body = `secret=${encodeURIComponent(secret)}&response=${encodeURIComponent(token || '')}`;
    const options = {
      hostname: 'www.google.com',
      port: 443,
      path: '/recaptcha/api/siteverify',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
      },
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          // score is only present for v3; v2 tokens have no score field
          const passed = result.success && (result.score === undefined || result.score >= 0.5);
          resolve(passed);
        } catch (_) { resolve(false); }
      });
    });
    req.on('error', () => resolve(false));
    req.write(body);
    req.end();
  });
}

// Rate limiter: 5 attempts per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login
router.post(
  '/login',
  loginLimiter,
  [
    body('username')
      .trim()
      .notEmpty().withMessage('Username is required.')
      .isLength({ min: 3, max: 50 }).withMessage('Username must be between 3 and 50 characters.')
      .escape(),
    body('password')
      .notEmpty().withMessage('Password is required.')
      .isLength({ min: 6, max: 128 }).withMessage('Password must be between 6 and 128 characters.'),
    body('recaptchaToken')
      .optional({ nullable: true })
      .isString()
      .isLength({ max: 4096 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { username, password, recaptchaToken } = req.body;

    // reCAPTCHA verification (enforced when RECAPTCHA_SECRET_KEY is set)
    if (process.env.RECAPTCHA_SECRET_KEY) {
      if (!recaptchaToken) {
        return res.status(400).json({ error: 'reCAPTCHA token is required.' });
      }
      const captchaOk = await verifyRecaptcha(recaptchaToken);
      if (!captchaOk) {
        return res.status(400).json({ error: 'reCAPTCHA verification failed. Please try again.' });
      }
    }

    try {
      const db = getDb();
      const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

      if (!user) {
        // Timing-safe: still run bcrypt even on missing user
        await bcrypt.compare(password, '$2a$12$invalidhashfortimingsafety000000000000000000000');
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const passwordMatch = await bcrypt.compare(password, user.password_hash);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      res.cookie('token', token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 8 * 60 * 60 * 1000, // 8 hours
      });

      return res.json({
        message: 'Login successful.',
        user: { id: user.id, username: user.username, role: user.role },
      });
    } catch (err) {
      console.error('[Auth] Login error:', err);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });
  return res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/verify
router.get('/verify', (req, res) => {
  const token = req.cookies && req.cookies.token;

  if (!token) {
    return res.status(401).json({ authenticated: false });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return res.json({
      authenticated: true,
      user: { id: decoded.id, username: decoded.username, role: decoded.role },
    });
  } catch (err) {
    return res.status(401).json({ authenticated: false });
  }
});

module.exports = router;
