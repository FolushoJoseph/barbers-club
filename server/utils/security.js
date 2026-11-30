import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'barbers-club-jwt-secret-2026';
const JWT_EXPIRES_IN = '7d';

const WEAK_SEQUENCES = [
  '012345', '123456', '234567', '345678', '456789',
  '987654', '876543', '765432', '654321', '543210',
  '123123', '112233', '121212', '696969', '258000'
];

export function validatePin(pin) {
  if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) {
    return { valid: false, error: 'PIN must be exactly 6 digits' };
  }
  if (/^(\d)\1{5}$/.test(pin)) {
    return { valid: false, error: 'PIN cannot be all identical digits (e.g. 000000)' };
  }
  if (WEAK_SEQUENCES.includes(pin)) {
    return { valid: false, error: 'PIN is too predictable. Choose a stronger 6-digit PIN.' };
  }
  // Check 2-digit repeating pattern like 121212 or 454545
  if (/^(\d\d)\1\1$/.test(pin)) {
    return { valid: false, error: 'PIN cannot be a repeating 2-digit pattern' };
  }
  return { valid: true };
}

export function generateTempPin() {
  for (let i = 0; i < 100; i++) {
    const num = crypto.randomInt(100000, 999999);
    const candidate = String(num);
    if (validatePin(candidate).valid) {
      return candidate;
    }
  }
  return '482913';
}

export function hashPin(pin) {
  return bcrypt.hashSync(pin, 10);
}

export function verifyPin(pin, hash) {
  if (!pin || !hash) return false;
  return bcrypt.compareSync(pin, hash);
}

/**
 * Generates a salted SHA-256 verifier for offline unlock on known devices
 * without ever storing the raw PIN on the client.
 */
export function createOfflineVerifier(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.createHash('sha256').update(`${salt}:${pin}`).digest('hex');
  return { salt, hash };
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tv: user.tokenVersion || 1
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    shopId: user.shopId,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    status: user.status,
    phone: user.phone || '',
    commissionType: user.commissionType || 'percentage',
    commissionRate: user.commissionRate ?? 40,
    favoriteServiceIds: Array.isArray(user.favoriteServiceIds) ? user.favoriteServiceIds : [],
    lastPaymentMethod: user.lastPaymentMethod === 'transfer' ? 'transfer' : 'cash',
    mustChangePin: Boolean(user.mustChangePin),
    failedPinAttempts: user.failedPinAttempts || 0,
    lockedAt: user.lockedAt || null,
    createdAt: user.createdAt
  };
}

export function suggestUsername(name, existingUsers = [], excludeId = null) {
  const base = (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join('.') || 'staff';

  const taken = new Set(
    existingUsers
      .filter(u => u.id !== excludeId && u.username)
      .map(u => u.username.toLowerCase())
  );

  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}${counter}`)) {
    counter++;
  }
  return `${base}${counter}`;
}

export function logAuditEvent(db, {
  shopId = null,
  transactionId = 'SYSTEM',
  action,
  previousValue = null,
  newValue = null,
  changedBy,
  changedById,
  reason
}) {
  if (!db.data.auditLogs) db.data.auditLogs = [];
  db.data.auditLogs.push({
    id: `aud-${action}-${Date.now()}-${crypto.randomInt(100, 999)}`,
    shopId,
    transactionId,
    action,
    previousValue,
    newValue,
    changedBy: changedBy || 'System',
    changedById: changedById || 'system',
    reason: reason || '',
    timestamp: new Date().toISOString()
  });
}
