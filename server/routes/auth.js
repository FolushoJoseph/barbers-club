import express from 'express';
import crypto from 'crypto';
import { db, getStarterServices, slugifyShopCode, getShopById } from '../db.js';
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
import { sendResetCodeEmail } from '../utils/mailer.js';

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const RESET_CODE_TTL_MS = 15 * 60 * 1000;
// Testing mode: accept any 4-digit PIN in non-production unless ENFORCE_PIN=true
const TESTING_ANY_PIN = process.env.NODE_ENV !== 'production' && process.env.ENFORCE_PIN !== 'true';

// Lightweight in-memory IP rate limiter for auth attempts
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
    return res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
  }
  next();
}

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '';
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

// Check whether any shops exist
router.get('/setup-status', (req, res) => {
  const shopCount = Array.isArray(db.data.shops) ? db.data.shops.length : 0;
  res.json({ hasShops: shopCount > 0, shopCount, needsSetup: false });
});

// Check availability of a dash-free shop username during Create Shop
router.get('/check-shop-username', (req, res) => {
  const raw = String(req.query.username || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!raw || raw.length < 2) {
    return res.json({
      available: false,
      error: 'Use at least 2 letters or numbers (no dashes or spaces)',
      suggestion: slugifyShopCode(raw || 'shop', db.data.shops || [])
    });
  }
  const taken = (db.data.shops || []).some(s => String(s.code || '').toLowerCase() === raw) ||
    (db.data.users || []).some(u => u.role === 'admin' && String(u.username || '').toLowerCase() === raw);

  res.json({
    available: !taken,
    suggestion: taken ? slugifyShopCode(raw, db.data.shops || []) : raw
  });
});

// Create a new barbershop + single master shop login
router.post('/setup-shop', (req, res) => {
  const {
    shopName,
    username,
    ownerName,
    email,
    pin,
    confirmPin,
    currency,
    includeStarterServices = true
  } = req.body || {};

  if (!shopName || typeof shopName !== 'string' || !shopName.trim()) {
    return res.status(400).json({ error: 'Shop name is required' });
  }

  const cleanUsername = (
    typeof username === 'string' && username.trim()
      ? username.trim().toLowerCase()
      : slugifyShopCode(shopName, db.data.shops || [])
  ).replace(/[^a-z0-9]/g, '');

  if (!cleanUsername || !/^[a-z0-9]{2,32}$/.test(cleanUsername)) {
    return res.status(400).json({
      error: 'Shop username must be 2–32 letters or numbers (no dashes or spaces)'
    });
  }

  if (!Array.isArray(db.data.shops)) db.data.shops = [];
  const usernameTaken = db.data.shops.some(s => String(s.code || '').toLowerCase() === cleanUsername) ||
    (db.data.users || []).some(u => u.role === 'admin' && String(u.username || '').toLowerCase() === cleanUsername);
  if (usernameTaken) {
    return res.status(409).json({
      error: `Shop username "${cleanUsername}" is already taken. Try ${slugifyShopCode(cleanUsername, db.data.shops)}.`
    });
  }

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'A valid recovery email is required for PIN reset' });
  }

  if (pin !== confirmPin) {
    return res.status(400).json({ error: 'PINs do not match' });
  }

  const pinCheck = validatePin(pin);
  if (!pinCheck.valid) {
    return res.status(400).json({ error: pinCheck.error });
  }

  const now = new Date().toISOString();
  const shopId = `shop-${crypto.randomUUID().slice(0, 8)}`;
  const shop = {
    id: shopId,
    code: cleanUsername,
    name: shopName.trim(),
    email: cleanEmail,
    currency: typeof currency === 'string' && currency.trim() ? currency.trim() : '₦',
    defaultCommissionRate: 40,
    requireOverrideReason: false,
    allowBarberVoidRecentMinutes: 15,
    idleTimeoutMinutes: 0,
    createdAt: now
  };

  const starterServices = includeStarterServices ? getStarterServices(shopId) : [];

  const masterAccount = {
    id: `usr-owner-${crypto.randomUUID().slice(0, 8)}`,
    shopId,
    name: (typeof ownerName === 'string' && ownerName.trim()) ? ownerName.trim() : `${shopName.trim()} (Owner)`,
    username: cleanUsername,
    email: cleanEmail,
    pinHash: hashPin(pin),
    role: 'admin',
    roleLabel: 'Shop Owner',
    status: 'active',
    mustChangePin: false,
    failedPinAttempts: 0,
    lockedAt: null,
    tokenVersion: 1,
    favoriteServiceIds: [],
    lastPaymentMethod: 'cash',
    phone: '',
    commissionType: 'percentage',
    commissionRate: 0,
    createdAt: now
  };

  db.data.shops.push(shop);
  db.data.users.push(masterAccount);
  db.data.services.push(...starterServices);

  logAuditEvent(db, {
    shopId,
    transactionId: masterAccount.id,
    action: 'shop_setup',
    previousValue: null,
    newValue: { shopName: shop.name, shopUsername: shop.code, email: cleanEmail },
    changedBy: masterAccount.name,
    changedById: masterAccount.id,
    reason: 'New barbershop created'
  });

  db.save();

  const token = signToken(masterAccount);
  const offlineVerifier = createOfflineVerifier(pin);

  res.status(201).json({
    token,
    user: sanitizeUser(masterAccount),
    offlineVerifier,
    shop,
    settings: { ...shop, shopName: shop.name, shopCode: shop.code }
  });
});

// Master shop login via shop username (or recovery email) + 4-digit PIN
router.post('/login', checkRateLimit, (req, res) => {
  const { pin, username, userId } = req.body || {};

  if (!pin || typeof pin !== 'string' || !/^\d{4}$/.test(pin.trim())) {
    return res.status(400).json({ error: 'Enter your 4-digit PIN' });
  }
  const cleanPin = pin.trim();

  let user = null;
  if (userId) {
    user = db.data.users.find(u => u.id === userId && u.role === 'admin');
  }
  if (!user && username && typeof username === 'string' && username.trim()) {
    const rawInput = username.trim().toLowerCase();
    const cleanInput = rawInput.replace(/[^a-z0-9@._-]/g, '');

    user = db.data.users.find(
      u => u.role === 'admin' && (
        (u.username && u.username.toLowerCase() === cleanInput) ||
        (u.email && u.email.toLowerCase() === rawInput)
      )
    );

    // Local testing convenience: auto-create shop + master account for any random shop username
    if (!user && TESTING_ANY_PIN) {
      const now = new Date().toISOString();
      const normalized = cleanInput.replace(/[^a-z0-9]/g, '') || 'testshop';
      const displayName = rawInput.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      const shopId = `shop-${crypto.randomUUID().slice(0, 8)}`;
      const starterServices = getStarterServices(shopId);

      const shop = {
        id: shopId,
        code: normalized,
        name: displayName,
        email: `${normalized}@example.com`,
        currency: '₦',
        defaultCommissionRate: 40,
        requireOverrideReason: false,
        allowBarberVoidRecentMinutes: 15,
        idleTimeoutMinutes: 0,
        createdAt: now
      };

      user = {
        id: `usr-owner-${crypto.randomUUID().slice(0, 8)}`,
        shopId,
        name: `${displayName} (Owner)`,
        username: normalized,
        email: shop.email,
        pinHash: hashPin(cleanPin),
        role: 'admin',
        roleLabel: 'Shop Owner',
        status: 'active',
        mustChangePin: false,
        failedPinAttempts: 0,
        lockedAt: null,
        tokenVersion: 1,
        favoriteServiceIds: [],
        lastPaymentMethod: 'cash',
        phone: '',
        commissionType: 'percentage',
        commissionRate: 0,
        createdAt: now
      };

      if (!Array.isArray(db.data.shops)) db.data.shops = [];
      db.data.shops.push(shop);
      db.data.users.push(user);
      db.data.services.push(...starterServices);
      db.save();
    }
  } else if (!user) {
    return res.status(400).json({ error: 'Shop username is required' });
  }

  if (!user) {
    return res.status(401).json({ error: 'Wrong shop username or PIN' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'This shop account is deactivated.' });
  }

  if (user.status === 'locked' && !TESTING_ANY_PIN) {
    return res.status(403).json({ error: 'Too many failed attempts. Use Forgot PIN to reset access.' });
  }

  const isMatch = TESTING_ANY_PIN ? true : verifyPin(cleanPin, user.pinHash);
  if (!isMatch) {
    user.failedPinAttempts = (user.failedPinAttempts || 0) + 1;
    if (user.failedPinAttempts >= MAX_FAILED_ATTEMPTS) {
      user.status = 'locked';
      user.lockedAt = new Date().toISOString();
      logAuditEvent(db, {
        shopId: user.shopId,
        transactionId: user.id,
        action: 'login_lockout',
        previousValue: { status: 'active', failedPinAttempts: MAX_FAILED_ATTEMPTS - 1 },
        newValue: { status: 'locked', failedPinAttempts: user.failedPinAttempts },
        changedBy: user.name,
        changedById: user.id,
        reason: `Account locked after ${MAX_FAILED_ATTEMPTS} consecutive failed PIN attempts`
      });
      db.save();
      return res.status(403).json({ error: 'Too many failed attempts. Use Forgot PIN to reset access.' });
    }
    db.save();
    return res.status(401).json({ error: 'Wrong shop username or PIN' });
  }

  if (user.failedPinAttempts > 0 || user.status === 'locked') {
    user.failedPinAttempts = 0;
    user.status = 'active';
    user.lockedAt = null;
    db.save();
  }

  const token = signToken(user);
  const offlineVerifier = createOfflineVerifier(cleanPin);
  const shop = getShopById(db, user.shopId);

  res.json({
    token,
    user: sanitizeUser(user),
    offlineVerifier,
    shop
  });
});

// Request a 6-digit PIN reset code via SMTP email
router.post('/forgot-pin', checkRateLimit, async (req, res) => {
  const { identifier } = req.body || {};
  const clean = typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';
  if (!clean) {
    return res.status(400).json({ error: 'Enter your shop username or recovery email' });
  }

  const user = db.data.users.find(
    u => u.role === 'admin' && (
      (u.username && u.username.toLowerCase() === clean) ||
      (u.email && u.email.toLowerCase() === clean)
    )
  );

  if (!user) {
    return res.status(404).json({ error: 'No shop account found with that username or email' });
  }

  const shop = getShopById(db, user.shopId);
  const recoveryEmail = user.email || shop?.email;
  if (!recoveryEmail) {
    return res.status(400).json({ error: 'No recovery email is set on this shop account' });
  }

  const code = String(crypto.randomInt(100000, 999999));
  user.resetCodeHash = hashResetCode(code);
  user.resetCodeExpiresAt = Date.now() + RESET_CODE_TTL_MS;
  user.resetAttempts = 0;
  db.save();

  try {
    const mailResult = await sendResetCodeEmail({
      to: recoveryEmail,
      shopName: shop?.name || user.name,
      code
    });

    res.json({
      message: mailResult.devFallback
        ? `Dev mode (SMTP not configured): use code ${code}`
        : `Reset code sent to ${maskEmail(recoveryEmail)}`,
      maskedEmail: maskEmail(recoveryEmail),
      ...(mailResult.devFallback ? { devCode: code } : {})
    });
  } catch (err) {
    console.error('SMTP reset email failed:', err);
    res.status(500).json({ error: err.message || 'Could not send reset email' });
  }
});

// Verify SMTP reset code and set a new 4-digit PIN
router.post('/reset-pin', checkRateLimit, (req, res) => {
  const { identifier, code, newPin, confirmPin } = req.body || {};
  const clean = typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';
  const cleanCode = typeof code === 'string' ? code.trim() : '';

  if (!clean || !cleanCode) {
    return res.status(400).json({ error: 'Shop username/email and verification code are required' });
  }
  if (!newPin || newPin !== confirmPin) {
    return res.status(400).json({ error: 'New PINs do not match' });
  }

  const pinCheck = validatePin(newPin);
  if (!pinCheck.valid) {
    return res.status(400).json({ error: pinCheck.error });
  }

  const user = db.data.users.find(
    u => u.role === 'admin' && (
      (u.username && u.username.toLowerCase() === clean) ||
      (u.email && u.email.toLowerCase() === clean)
    )
  );

  if (!user || !user.resetCodeHash || !user.resetCodeExpiresAt) {
    return res.status(400).json({ error: 'No active reset request found. Request a new code.' });
  }

  if (Date.now() > user.resetCodeExpiresAt) {
    delete user.resetCodeHash;
    delete user.resetCodeExpiresAt;
    db.save();
    return res.status(400).json({ error: 'Reset code expired. Request a new one.' });
  }

  if ((user.resetAttempts || 0) >= MAX_FAILED_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many invalid attempts. Request a new reset code.' });
  }

  if (hashResetCode(cleanCode) !== user.resetCodeHash) {
    user.resetAttempts = (user.resetAttempts || 0) + 1;
    db.save();
    return res.status(400).json({ error: 'Invalid verification code' });
  }

  user.pinHash = hashPin(newPin);
  user.status = 'active';
  user.failedPinAttempts = 0;
  user.lockedAt = null;
  user.tokenVersion = (user.tokenVersion || 1) + 1;
  delete user.resetCodeHash;
  delete user.resetCodeExpiresAt;
  delete user.resetAttempts;

  logAuditEvent(db, {
    shopId: user.shopId,
    transactionId: user.id,
    action: 'pin_reset',
    previousValue: null,
    newValue: { username: user.username },
    changedBy: user.name,
    changedById: user.id,
    reason: 'Master shop PIN reset via recovery email'
  });

  db.save();

  const token = signToken(user);
  const offlineVerifier = createOfflineVerifier(newPin);
  const shop = getShopById(db, user.shopId);

  res.json({
    token,
    user: sanitizeUser(user),
    offlineVerifier,
    shop,
    message: 'PIN reset successfully'
  });
});

// Change own 4-digit PIN (authenticated)
router.post('/change-pin', authenticate, (req, res) => {
  const { currentPin, newPin, confirmPin } = req.body || {};

  if (!newPin || newPin !== confirmPin) {
    return res.status(400).json({ error: 'New PINs do not match' });
  }

  const user = req.user;
  if (currentPin && typeof currentPin === 'string' && currentPin.trim()) {
    if (!TESTING_ANY_PIN && !verifyPin(currentPin.trim(), user.pinHash)) {
      return res.status(401).json({ error: 'Current PIN is incorrect' });
    }
    if (currentPin.trim() === String(newPin).trim()) {
      return res.status(400).json({ error: 'New PIN must be different from your current PIN' });
    }
  } else if (!TESTING_ANY_PIN && verifyPin(String(newPin), user.pinHash)) {
    return res.status(400).json({ error: 'New PIN must be different from your current PIN' });
  }

  if (!TESTING_ANY_PIN) {
    const check = validatePin(newPin);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }
  } else if (!/^\d{4}$/.test(String(newPin))) {
    return res.status(400).json({ error: 'PIN must be 4 digits' });
  }

  user.pinHash = hashPin(newPin);
  user.tokenVersion = (user.tokenVersion || 1) + 1;

  logAuditEvent(db, {
    shopId: user.shopId,
    transactionId: user.id,
    action: 'pin_change',
    previousValue: null,
    newValue: { username: user.username },
    changedBy: user.name,
    changedById: user.id,
    reason: 'Shop PIN updated from profile'
  });

  db.save();

  const token = signToken(user);
  const offlineVerifier = createOfflineVerifier(newPin);

  res.json({
    token,
    user: sanitizeUser(user),
    offlineVerifier,
    message: 'PIN updated successfully'
  });
});

// Get current logged-in shop account
router.get('/me', authenticate, (req, res) => {
  res.json({ user: sanitizeUser(req.user), shop: getShopById(db, req.user.shopId) });
});

// Persist POS preferences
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
