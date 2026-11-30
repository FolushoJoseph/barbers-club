import express from 'express';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import {
  generateTempPin,
  hashPin,
  sanitizeUser,
  suggestUsername,
  logAuditEvent
} from '../utils/security.js';

const router = express.Router();

// List employees (supports optional startDate / endDate for Staff Earnings)
router.get('/', authenticate, (req, res) => {
  const shopUsers = db.data.users.filter(u => u.shopId === req.user.shopId);

  // If barber requests, return safe active list for UI selectors
  if (req.user.role !== 'admin') {
    const safeList = shopUsers
      .filter(u => u.status === 'active')
      .map(u => ({
        id: u.id,
        shopId: u.shopId,
        name: u.name,
        username: u.username,
        role: u.role,
        status: u.status
      }));
    return res.json({ employees: safeList });
  }

  const { startDate, endDate } = req.query;

  // Admin gets sanitized details with period-filtered performance aggregates (NEVER pinHash)
  const employees = shopUsers.map(u => {
    let barberSales = db.data.transactions.filter(
      t => t.shopId === req.user.shopId && t.employeeId === u.id && t.status === 'completed'
    );
    if (startDate) barberSales = barberSales.filter(t => t.date >= startDate);
    if (endDate) barberSales = barberSales.filter(t => t.date <= endDate);

    const totalRevenue = barberSales.reduce((sum, t) => sum + t.totalAmount, 0);
    const salesCount = barberSales.length;
    const avgSale = salesCount > 0 ? Math.round(totalRevenue / salesCount) : 0;

    let estimatedEarnings = 0;
    if (u.commissionType === 'percentage') {
      estimatedEarnings = Math.round((totalRevenue * (u.commissionRate || 0)) / 100);
    } else if (u.commissionType === 'fixed') {
      estimatedEarnings = salesCount * (u.commissionRate || 0);
    }

    return {
      ...sanitizeUser(u),
      salesCount,
      totalRevenue,
      avgSale,
      estimatedEarnings
    };
  });

  res.json({ employees });
});

// Check username availability & suggest alternative (Admin only)
router.get('/check-username', authenticate, requireAdmin, (req, res) => {
  const { username = '', excludeId = '' } = req.query;
  const clean = String(username).trim().toLowerCase();
  const shopUsers = db.data.users.filter(u => u.shopId === req.user.shopId);

  if (!clean || !/^[a-z0-9._-]{2,32}$/.test(clean)) {
    return res.json({
      available: false,
      error: 'Use 2–32 lowercase letters, numbers, dots, or underscores',
      suggestion: suggestUsername(clean, shopUsers, excludeId || null)
    });
  }

  const exists = shopUsers.some(
    u => u.id !== excludeId && u.username && u.username.toLowerCase() === clean
  );

  res.json({
    available: !exists,
    suggestion: exists ? suggestUsername(clean, shopUsers, excludeId || null) : clean
  });
});

// Add employee (Admin only) — generates one-time 6-digit temp PIN, status = 'invited'
router.post('/', authenticate, requireAdmin, (req, res) => {
  const {
    name,
    username,
    email,
    phone = '',
    role = 'barber',
    commissionType = 'percentage',
    commissionRate = 40
  } = req.body || {};

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ error: 'Staff name is required' });
  }

  const shopUsers = db.data.users.filter(u => u.shopId === req.user.shopId);
  const cleanUsername = (username || suggestUsername(name, shopUsers))
    .trim()
    .toLowerCase();

  if (!/^[a-z0-9._-]{2,32}$/.test(cleanUsername)) {
    return res.status(400).json({ error: 'Username must be 2–32 lowercase characters (letters, numbers, ., _, -)' });
  }

  const duplicate = shopUsers.find(
    u => u.username && u.username.toLowerCase() === cleanUsername
  );
  if (duplicate) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const existingCount = shopUsers.length;
  const validRole = ['admin', 'barber'].includes(role) ? role : 'barber';
  const newId = `usr-${validRole === 'admin' ? 'owner' : 'barber'}-${String(existingCount + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-3)}`;
  const now = new Date().toISOString();
  const temporaryPin = generateTempPin();
  const shopServiceIds = db.data.services
    .filter(s => s.shopId === req.user.shopId && s.status === 'active')
    .slice(0, 5)
    .map(s => s.id);

  const newEmployee = {
    id: newId,
    shopId: req.user.shopId,
    name: name.trim(),
    username: cleanUsername,
    email: email ? email.trim() : `${cleanUsername}@barbersclub.com`,
    pinHash: hashPin(temporaryPin),
    role: validRole,
    status: 'invited',
    mustChangePin: true,
    failedPinAttempts: 0,
    lockedAt: null,
    tokenVersion: 1,
    favoriteServiceIds: shopServiceIds,
    lastPaymentMethod: 'cash',
    phone: phone.trim(),
    commissionType: ['percentage', 'fixed'].includes(commissionType) ? commissionType : 'percentage',
    commissionRate: Number(commissionRate) || 0,
    createdAt: now
  };

  db.data.users.push(newEmployee);
  logAuditEvent(db, {
    shopId: req.user.shopId,
    transactionId: newEmployee.id,
    action: 'staff_create',
    previousValue: null,
    newValue: { name: newEmployee.name, username: newEmployee.username, role: newEmployee.role, status: 'invited' },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: `Created ${newEmployee.role} account for ${newEmployee.name}`
  });
  db.save();

  res.status(201).json({
    employee: sanitizeUser(newEmployee),
    temporaryPin,
    message: 'Staff account created. Share the temporary PIN once.'
  });
});

// Edit employee (Admin only) — never accepts/returns plaintext PIN
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const user = db.data.users.find(u => u.id === req.params.id && u.shopId === req.user.shopId);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const { name, username, email, phone, role, commissionType, commissionRate } = req.body || {};

  if (username !== undefined) {
    const cleanUsername = String(username).trim().toLowerCase();
    if (!/^[a-z0-9._-]{2,32}$/.test(cleanUsername)) {
      return res.status(400).json({ error: 'Invalid username format' });
    }
    const duplicate = db.data.users.find(
      u => u.shopId === req.user.shopId && u.id !== user.id && u.username && u.username.toLowerCase() === cleanUsername
    );
    if (duplicate) {
      return res.status(409).json({ error: 'Username already taken' });
    }
    user.username = cleanUsername;
  }

  const prevRole = user.role;
  if (name !== undefined && name.trim()) user.name = name.trim();
  if (email !== undefined) user.email = email.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (role !== undefined && ['admin', 'barber'].includes(role)) {
    if (prevRole === 'admin' && role === 'barber') {
      const activeAdmins = db.data.users.filter(u => u.shopId === req.user.shopId && u.role === 'admin' && u.status === 'active');
      if (activeAdmins.length <= 1 && user.status === 'active') {
        return res.status(400).json({ error: 'Cannot demote the sole active owner' });
      }
    }
    user.role = role;
  }
  if (commissionType !== undefined && ['percentage', 'fixed'].includes(commissionType)) {
    user.commissionType = commissionType;
  }
  if (commissionRate !== undefined) user.commissionRate = Number(commissionRate);

  if (prevRole !== user.role) {
    logAuditEvent(db, {
      shopId: req.user.shopId,
      transactionId: user.id,
      action: 'role_change',
      previousValue: { role: prevRole },
      newValue: { role: user.role },
      changedBy: req.user.name,
      changedById: req.user.id,
      reason: `Changed ${user.name}'s role from ${prevRole} to ${user.role}`
    });
  }

  db.save();

  res.json({ employee: sanitizeUser(user), message: 'Staff details updated' });
});

// Reset PIN (Admin only) — generates one-time temp PIN, forces setup on next login, invalidates sessions
router.post('/:id/reset-pin', authenticate, requireAdmin, (req, res) => {
  const user = db.data.users.find(u => u.id === req.params.id && u.shopId === req.user.shopId);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }
  if (user.status === 'inactive') {
    return res.status(400).json({ error: 'Reactivate this account before resetting its PIN' });
  }

  const temporaryPin = generateTempPin();
  const prevStatus = user.status;

  user.pinHash = hashPin(temporaryPin);
  user.mustChangePin = true;
  user.status = 'invited';
  user.failedPinAttempts = 0;
  user.lockedAt = null;
  user.tokenVersion = (user.tokenVersion || 1) + 1;

  logAuditEvent(db, {
    shopId: req.user.shopId,
    transactionId: user.id,
    action: 'pin_reset',
    previousValue: { status: prevStatus },
    newValue: { status: 'invited', mustChangePin: true },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: `Owner reset PIN for ${user.name}`
  });

  db.save();

  res.json({
    employee: sanitizeUser(user),
    temporaryPin,
    message: 'PIN reset. Share the temporary PIN once.'
  });
});

// Unlock locked account (Admin only)
router.post('/:id/unlock', authenticate, requireAdmin, (req, res) => {
  const user = db.data.users.find(u => u.id === req.params.id && u.shopId === req.user.shopId);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }
  if (user.status !== 'locked') {
    return res.status(400).json({ error: 'Account is not locked' });
  }

  const nextStatus = user.mustChangePin ? 'invited' : 'active';
  user.status = nextStatus;
  user.failedPinAttempts = 0;
  user.lockedAt = null;

  logAuditEvent(db, {
    shopId: req.user.shopId,
    transactionId: user.id,
    action: 'account_unlock',
    previousValue: { status: 'locked' },
    newValue: { status: nextStatus },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: `Owner unlocked ${user.name}'s account`
  });

  db.save();

  res.json({
    employee: sanitizeUser(user),
    message: `${user.name} unlocked`
  });
});

// Toggle employee status: active <-> inactive (Admin only)
router.patch('/:id/status', authenticate, requireAdmin, (req, res) => {
  const user = db.data.users.find(u => u.id === req.params.id && u.shopId === req.user.shopId);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const { status } = req.body || {};
  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ error: 'Status must be "active" or "inactive"' });
  }

  if (user.role === 'admin' && status === 'inactive') {
    const activeAdmins = db.data.users.filter(u => u.shopId === req.user.shopId && u.role === 'admin' && u.status === 'active');
    if (activeAdmins.length <= 1) {
      return res.status(400).json({ error: 'Cannot deactivate the sole active administrator account' });
    }
  }

  const prevStatus = user.status;
  user.status = status;
  if (status === 'inactive') {
    user.tokenVersion = (user.tokenVersion || 1) + 1; // End active sessions
  } else {
    user.failedPinAttempts = 0;
    user.lockedAt = null;
    if (user.mustChangePin) {
      user.status = 'invited';
    }
  }

  logAuditEvent(db, {
    shopId: req.user.shopId,
    transactionId: user.id,
    action: status === 'inactive' ? 'staff_deactivate' : 'staff_reactivate',
    previousValue: { status: prevStatus },
    newValue: { status: user.status },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: `Owner ${status === 'inactive' ? 'deactivated' : 'reactivated'} ${user.name}`
  });

  db.save();

  res.json({
    employee: sanitizeUser(user),
    message: `${user.name} ${status === 'inactive' ? 'deactivated' : 'reactivated'}`
  });
});

// Permanently delete a deactivated employee (Admin only)
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const index = db.data.users.findIndex(u => u.id === req.params.id && u.shopId === req.user.shopId);
  if (index === -1) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const target = db.data.users[index];
  if (target.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account' });
  }
  if (target.status !== 'inactive') {
    return res.status(400).json({ error: 'Deactivate this staff member before deleting' });
  }

  db.data.users.splice(index, 1);

  logAuditEvent(db, {
    shopId: req.user.shopId,
    transactionId: target.id,
    action: 'staff_delete',
    previousValue: { name: target.name, username: target.username, role: target.role, status: target.status },
    newValue: null,
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: `Owner permanently deleted deactivated staff member ${target.name}`
  });

  db.save();

  res.json({ message: `${target.name} deleted permanently` });
});

// Get individual barber performance
router.get('/:id/performance', authenticate, (req, res) => {
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Access denied: cannot view other barbers\' performance' });
  }

  const user = db.data.users.find(u => u.id === req.params.id && u.shopId === req.user.shopId);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const { startDate, endDate } = req.query;
  let sales = db.data.transactions.filter(t => t.shopId === req.user.shopId && t.employeeId === user.id && t.status === 'completed');

  if (startDate) sales = sales.filter(t => t.date >= startDate);
  if (endDate) sales = sales.filter(t => t.date <= endDate);

  const revenue = sales.reduce((sum, t) => sum + t.totalAmount, 0);
  const count = sales.length;
  const avgSale = count > 0 ? Math.round(revenue / count) : 0;

  const serviceCounts = {};
  for (const s of sales) {
    for (const item of s.items) {
      serviceCounts[item.serviceName] = (serviceCounts[item.serviceName] || 0) + item.quantity;
    }
  }

  let estimatedEarnings = 0;
  if (user.commissionType === 'percentage') {
    estimatedEarnings = Math.round((revenue * (user.commissionRate || 0)) / 100);
  } else if (user.commissionType === 'fixed') {
    estimatedEarnings = count * (user.commissionRate || 0);
  }

  res.json({
    barber: sanitizeUser(user),
    metrics: {
      salesCount: count,
      revenueGenerated: revenue,
      averageSale: avgSale,
      estimatedEarnings,
      serviceBreakdown: serviceCounts
    }
  });
});

export default router;
