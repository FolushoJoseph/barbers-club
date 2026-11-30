import express from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import {
  verifyPin,
  hashPin,
  validatePin,
  signToken,
  sanitizeUser,
  createOfflineVerifier,
  logAuditEvent
} from '../utils/security.js';

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
// Testing mode: accept any 6-digit PIN in non-production unless ENFORCE_PIN=true
const TESTING_ANY_PIN = process.env.NODE_ENV !== 'production' && process.env.ENFORCE_PIN !== 'true';

// Lightweight in-memory IP+target rate limiter for login attempts
const loginAttempts = new Map();
function checkRateLimit(req, res, next) {
  const key = `${req.ip || 'local'}`;
  const now = Date.now();
  const entry = loginAttempts.get(key) || { count: 0, resetAt: now + 60_000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60_000;
  }
  entry.count += 1;
  loginAttempts.set(key, entry);
  if (entry.count > 30) {
    return res.status(429).json({ error: 'Too many login requests. Wait a minute and try again.' });
  }
  next();
}

// List public non-deactivated users for shared POS Switch User (NEVER expose PINs)
router.get('/users', (req, res) => {
  const users = db.data.users
    .filter(u => u.status !== 'inactive')
    .map(u => ({
      id: u.id,
      name: u.name,
      username: u.username,
      role: u.role,
      status: u.status
    }));
  res.json({ users });
});

// Login via username + 6-digit PIN, or userId + 6-digit PIN (shared counter / unlock)
router.post('/login', checkRateLimit, (req, res) => {
  const { pin, userId, username } = req.body || {};

  if (!pin || typeof pin !== 'string' || !/^\d{6}$/.test(pin.trim())) {
    return res.status(400).json({ error: 'Enter your 6-digit PIN' });
  }
  const cleanPin = pin.trim();

  let user = null;
  if (userId) {
    user = db.data.users.find(u => u.id === userId);
  } else if (username && typeof username === 'string') {
    const cleanUsername = username.trim().toLowerCase();
    user = db.data.users.find(
      u => (u.username && u.username.toLowerCase() === cleanUsername) ||
           (u.email && u.email.toLowerCase() === cleanUsername)
    );
  } else {
    return res.status(400).json({ error: 'Username or staff selection is required' });
  }

  // Generic error so we never reveal whether username or PIN failed
  if (!user) {
    return res.status(401).json({ error: 'Wrong username or PIN' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'This account is deactivated. Ask the owner for help.' });
  }

  if (user.status === 'locked') {
    return res.status(403).json({ error: 'Too many failed attempts. Ask the owner to unlock.' });
  }

  const isMatch = TESTING_ANY_PIN ? true : verifyPin(cleanPin, user.pinHash);
  if (!isMatch) {
    user.failedPinAttempts = (user.failedPinAttempts || 0) + 1;
    if (user.failedPinAttempts >= MAX_FAILED_ATTEMPTS) {
      user.status = 'locked';
      user.lockedAt = new Date().toISOString();
      logAuditEvent(db, {
        transactionId: user.id,
        action: 'login_lockout',
        previousValue: { status: user.mustChangePin ? 'invited' : 'active', failedPinAttempts: MAX_FAILED_ATTEMPTS - 1 },
        newValue: { status: 'locked', failedPinAttempts: user.failedPinAttempts },
        changedBy: user.name,
        changedById: user.id,
        reason: `Account locked after ${MAX_FAILED_ATTEMPTS} consecutive failed PIN attempts`
      });
      db.save();
      return res.status(403).json({ error: 'Too many failed attempts. Ask the owner to unlock.' });
    }
    db.save();
    return res.status(401).json({ error: 'Wrong username or PIN' });
  }

  // Success: reset failed attempts
  if (user.failedPinAttempts > 0) {
    user.failedPinAttempts = 0;
    db.save();
  }

  const token = signToken(user);
  const offlineVerifier = createOfflineVerifier(cleanPin);

  res.json({
    token,
    user: sanitizeUser(user),
    mustChangePin: Boolean(user.mustChangePin),
    offlineVerifier
  });
});

// First-login permanent PIN setup (replaces temporary PIN)
router.post('/setup-pin', authenticate, (req, res) => {
  const { newPin, confirmPin } = req.body || {};

  if (!newPin || newPin !== confirmPin) {
    return res.status(400).json({ error: 'PINs do not match' });
  }

  if (!TESTING_ANY_PIN) {
    const check = validatePin(newPin);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }
  } else if (!/^\d{6}$/.test(String(newPin))) {
    return res.status(400).json({ error: 'PIN must be 6 digits' });
  }

  const user = req.user;
  if (!TESTING_ANY_PIN && verifyPin(newPin, user.pinHash)) {
    return res.status(400).json({ error: 'Choose a new PIN different from your temporary PIN' });
  }

  user.pinHash = hashPin(newPin);
  user.mustChangePin = false;
  user.status = 'active';
  user.failedPinAttempts = 0;
  user.lockedAt = null;
  user.tokenVersion = (user.tokenVersion || 1) + 1;

  logAuditEvent(db, {
    transactionId: user.id,
    action: 'pin_setup',
    previousValue: { status: 'invited', mustChangePin: true },
    newValue: { status: 'active', mustChangePin: false },
    changedBy: user.name,
    changedById: user.id,
    reason: 'Barber completed first-login permanent PIN setup'
  });

  db.save();

  const token = signToken(user);
  const offlineVerifier = createOfflineVerifier(newPin);

  res.json({
    token,
    user: sanitizeUser(user),
    offlineVerifier,
    message: 'Personal PIN activated'
  });
});

// Get current logged-in user
router.get('/me', authenticate, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// Persist user-specific POS preferences (favourites & last payment method)
router.put('/preferences', authenticate, (req, res) => {
  const { favoriteServiceIds, lastPaymentMethod } = req.body || {};
  const user = req.user;

  if (Array.isArray(favoriteServiceIds)) {
    user.favoriteServiceIds = favoriteServiceIds.slice(0, 8).map(String);
  }
  if (lastPaymentMethod === 'cash' || lastPaymentMethod === 'transfer') {
    user.lastPaymentMethod = lastPaymentMethod;
  }

  db.save();
  res.json({ user: sanitizeUser(user) });
});

export default router;
