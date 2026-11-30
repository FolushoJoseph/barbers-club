import express from 'express';
import crypto from 'crypto';
import { db, getStarterServices, slugifyShopCode, getShopById } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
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

// Check whether any shops exist (used for optional onboarding hints; users can always Sign in or Create shop)
router.get('/setup-status', (req, res) => {
  const shopCount = Array.isArray(db.data.shops) ? db.data.shops.length : 0;
  res.json({ hasShops: shopCount > 0, shopCount, needsSetup: false });
});

// Create a new barbershop + owner account (multi-shop)
router.post('/setup-shop', (req, res) => {
  const {
    shopName,
    shopCode,
    ownerName,
    username,
    pin,
    confirmPin,
    currency,
    includeStarterServices = true
  } = req.body || {};

  if (!shopName || typeof shopName !== 'string' || !shopName.trim()) {
    return res.status(400).json({ error: 'Shop name is required' });
  }
  if (!ownerName || typeof ownerName !== 'string' || !ownerName.trim()) {
    return res.status(400).json({ error: 'Owner name is required' });
  }

  const cleanUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (!cleanUsername || !/^[a-z0-9._-]{2,32}$/.test(cleanUsername)) {
    return res.status(400).json({
      error: 'Username must be 2-32 characters (letters, numbers, ., _, or -)'
    });
  }

  if (pin !== confirmPin) {
    return res.status(400).json({ error: 'PINs do not match' });
  }

  const pinCheck = validatePin(pin);
  if (!pinCheck.valid) {
    return res.status(400).json({ error: pinCheck.error });
  }

  if (!Array.isArray(db.data.shops)) db.data.shops = [];
  const requestedCode = typeof shopCode === 'string' && shopCode.trim()
    ? shopCode.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
    : '';
  if (requestedCode && db.data.shops.some(s => String(s.code).toLowerCase() === requestedCode)) {
    return res.status(409).json({ error: 'That shop code is already taken. Try another.' });
  }

  const now = new Date().toISOString();
  const shopId = `shop-${crypto.randomUUID().slice(0, 8)}`;
  const finalCode = requestedCode || slugifyShopCode(shopName, db.data.shops);
  const shop = {
    id: shopId,
    code: finalCode,
    name: shopName.trim(),
    currency: typeof currency === 'string' && currency.trim() ? currency.trim() : '₦',
    defaultCommissionRate: 40,
    requireOverrideReason: true,
    allowBarberVoidRecentMinutes: 15,
    idleTimeoutMinutes: 5,
    createdAt: now
  };

  const starterServices = includeStarterServices ? getStarterServices(shopId) : [];
  const favoriteServiceIds = starterServices.slice(0, 5).map(s => s.id);

  const owner = {
    id: `usr-owner-${crypto.randomUUID().slice(0, 8)}`,
    shopId,
    name: ownerName.trim(),
    username: cleanUsername,
    email: '',
    pinHash: hashPin(pin),
    role: 'admin',
    status: 'active',
    mustChangePin: false,
    failedPinAttempts: 0,
    lockedAt: null,
    tokenVersion: 1,
    favoriteServiceIds,
    lastPaymentMethod: 'cash',
    phone: '',
    commissionType: 'percentage',
    commissionRate: 0,
    createdAt: now
  };

  db.data.shops.push(shop);
  db.data.users.push(owner);
  db.data.services.push(...starterServices);

  logAuditEvent(db, {
    shopId,
    transactionId: owner.id,
    action: 'shop_setup',
    previousValue: null,
    newValue: { shopName: shop.name, shopCode: shop.code, owner: owner.username },
    changedBy: owner.name,
    changedById: owner.id,
    reason: 'New barbershop created'
  });

  db.save();

  const token = signToken(owner);
  const offlineVerifier = createOfflineVerifier(pin);

  res.status(201).json({
    token,
    user: sanitizeUser(owner),
    offlineVerifier,
    shop,
    settings: { ...shop, shopName: shop.name, shopCode: shop.code }
  });
});

// List public non-deactivated users for shared POS Switch User (scoped by shopCode or authenticated shop)
router.get('/users', (req, res) => {
  const { shopCode } = req.query;
  const shops = Array.isArray(db.data.shops) ? db.data.shops : [];

  let targetShop = null;
  if (typeof shopCode === 'string' && shopCode.trim()) {
    const cleanCode = shopCode.trim().toLowerCase();
    targetShop = shops.find(s => String(s.code).toLowerCase() === cleanCode);
    if (!targetShop) {
      return res.json({ users: [], shopNotFound: true });
    }
  } else if (shops.length === 1) {
    targetShop = shops[0];
  } else if (shops.length > 1) {
    return res.json({ users: [], requiresShopCode: true });
  } else {
    return res.json({ users: [] });
  }

  const users = db.data.users
    .filter(u => u.shopId === targetShop.id && u.status !== 'inactive')
    .map(u => ({
      id: u.id,
      shopId: u.shopId,
      name: u.name,
      username: u.username,
      role: u.role,
      status: u.status
    }));
  res.json({ users, shop: { id: targetShop.id, code: targetShop.code, name: targetShop.name } });
});

// Login via username + 6-digit PIN (+ optional shopCode), or userId + 6-digit PIN (shared counter / unlock)
router.post('/login', checkRateLimit, (req, res) => {
  const { pin, userId, username, shopCode } = req.body || {};

  if (!pin || typeof pin !== 'string' || !/^\d{4}$/.test(pin.trim())) {
    return res.status(400).json({ error: 'Enter your 4-digit PIN' });
  }
  const cleanPin = pin.trim();

  let user = null;
  if (userId) {
    user = db.data.users.find(u => u.id === userId);
  } else if (username && typeof username === 'string') {
    const cleanUsername = username.trim().toLowerCase();
    if (shopCode && typeof shopCode === 'string' && shopCode.trim()) {
      const cleanCode = shopCode.trim().toLowerCase();
      let targetShop = (db.data.shops || []).find(s => String(s.code).toLowerCase() === cleanCode);
      if (!targetShop && TESTING_ANY_PIN) {
        const now = new Date().toISOString();
        const shopId = `shop-${crypto.randomUUID().slice(0, 8)}`;
        const starterServices = getStarterServices(shopId);
        targetShop = {
          id: shopId,
          code: cleanCode,
          name: cleanCode.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          currency: '₦',
          defaultCommissionRate: 40,
          requireOverrideReason: true,
          allowBarberVoidRecentMinutes: 15,
          idleTimeoutMinutes: 5,
          createdAt: now
        };
        if (!Array.isArray(db.data.shops)) db.data.shops = [];
        db.data.shops.push(targetShop);
        db.data.services.push(...starterServices);
        db.save();
      }
      if (!targetShop) {
        return res.status(401).json({ error: 'Shop code not found' });
      }
      user = db.data.users.find(
        u => u.shopId === targetShop.id &&
          ((u.username && u.username.toLowerCase() === cleanUsername) ||
            (u.email && u.email.toLowerCase() === cleanUsername))
      );
      if (!user && TESTING_ANY_PIN) {
        const now = new Date().toISOString();
        const shopUsers = db.data.users.filter(u => u.shopId === targetShop.id);
        const isFirstInShop = shopUsers.length === 0;
        const shopServices = db.data.services.filter(s => s.shopId === targetShop.id);
        user = {
          id: `usr-${isFirstInShop ? 'owner' : 'barber'}-${crypto.randomUUID().slice(0, 8)}`,
          shopId: targetShop.id,
          name: cleanUsername.replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          username: cleanUsername,
          email: '',
          pinHash: hashPin(cleanPin),
          role: isFirstInShop ? 'admin' : 'barber',
          status: 'active',
          mustChangePin: false,
          failedPinAttempts: 0,
          lockedAt: null,
          tokenVersion: 1,
          favoriteServiceIds: shopServices.slice(0, 5).map(s => s.id),
          lastPaymentMethod: 'cash',
          phone: '',
          commissionType: 'percentage',
          commissionRate: isFirstInShop ? 0 : 40,
          createdAt: now
        };
        db.data.users.push(user);
        db.save();
      }
    } else {
      const matches = db.data.users.filter(
        u => (u.username && u.username.toLowerCase() === cleanUsername) ||
             (u.email && u.email.toLowerCase() === cleanUsername)
      );
      if (matches.length > 1) {
        return res.status(400).json({ error: 'Multiple shops use this username. Enter your shop code.' });
      }
      user = matches[0] || null;
      if (!user && TESTING_ANY_PIN) {
        const now = new Date().toISOString();
        if (!Array.isArray(db.data.shops)) db.data.shops = [];
        let targetShop = db.data.shops[0];
        if (!targetShop) {
          const shopId = `shop-${crypto.randomUUID().slice(0, 8)}`;
          const starterServices = getStarterServices(shopId);
          targetShop = {
            id: shopId,
            code: 'local-test',
            name: 'Local Test Shop',
            currency: '₦',
            defaultCommissionRate: 40,
            requireOverrideReason: true,
            allowBarberVoidRecentMinutes: 15,
            idleTimeoutMinutes: 5,
            createdAt: now
          };
          db.data.shops.push(targetShop);
          db.data.services.push(...starterServices);
        }
        const shopUsers = db.data.users.filter(u => u.shopId === targetShop.id);
        const isFirstInShop = shopUsers.length === 0;
        const shopServices = db.data.services.filter(s => s.shopId === targetShop.id);
        user = {
          id: `usr-${isFirstInShop ? 'owner' : 'barber'}-${crypto.randomUUID().slice(0, 8)}`,
          shopId: targetShop.id,
          name: cleanUsername.replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          username: cleanUsername,
          email: '',
          pinHash: hashPin(cleanPin),
          role: isFirstInShop ? 'admin' : 'barber',
          status: 'active',
          mustChangePin: false,
          failedPinAttempts: 0,
          lockedAt: null,
          tokenVersion: 1,
          favoriteServiceIds: shopServices.slice(0, 5).map(s => s.id),
          lastPaymentMethod: 'cash',
          phone: '',
          commissionType: 'percentage',
          commissionRate: isFirstInShop ? 0 : 40,
          createdAt: now
        };
        db.data.users.push(user);
        db.save();
      }
    }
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
        shopId: user.shopId,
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
  const shop = getShopById(db, user.shopId);

  res.json({
    token,
    user: sanitizeUser(user),
    mustChangePin: Boolean(user.mustChangePin),
    offlineVerifier,
    shop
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
  } else if (!/^\d{4}$/.test(String(newPin))) {
    return res.status(400).json({ error: 'PIN must be 4 digits' });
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
    shopId: user.shopId,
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

// Change own 4-digit PIN (authenticated owner or barber)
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
    reason: 'User changed their PIN from profile'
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

// Direct user switch for authenticated Owner/Admin (no PIN required)
router.post('/switch-user', authenticate, requireAdmin, (req, res) => {
  const { userId } = req.body || {};
  if (!userId) {
    return res.status(400).json({ error: 'Target userId is required' });
  }
  const target = db.data.users.find(u => u.id === userId && u.shopId === req.user.shopId);
  if (!target) {
    return res.status(404).json({ error: 'Staff member not found' });
  }
  if (target.status === 'inactive') {
    return res.status(403).json({ error: 'This account is deactivated' });
  }

  const token = signToken(target);
  const shop = getShopById(db, target.shopId);
  res.json({
    token,
    user: sanitizeUser(target),
    mustChangePin: Boolean(target.mustChangePin),
    shop
  });
});

// Get current logged-in user
router.get('/me', authenticate, (req, res) => {
  res.json({ user: sanitizeUser(req.user), shop: getShopById(db, req.user.shopId) });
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
