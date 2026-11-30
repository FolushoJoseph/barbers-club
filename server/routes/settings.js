import express from 'express';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  res.json({ settings: db.data.settings });
});

router.put('/', authenticate, requireAdmin, (req, res) => {
  const {
    shopName,
    currency,
    defaultCommissionRate,
    requireOverrideReason,
    allowBarberVoidRecentMinutes,
    idleTimeoutMinutes
  } = req.body;

  if (shopName) db.data.settings.shopName = shopName.trim();
  if (currency) db.data.settings.currency = currency.trim();
  if (defaultCommissionRate !== undefined) db.data.settings.defaultCommissionRate = Number(defaultCommissionRate);
  if (requireOverrideReason !== undefined) db.data.settings.requireOverrideReason = Boolean(requireOverrideReason);
  if (allowBarberVoidRecentMinutes !== undefined) {
    db.data.settings.allowBarberVoidRecentMinutes = Math.max(0, Number(allowBarberVoidRecentMinutes) || 0);
  }
  if (idleTimeoutMinutes !== undefined) {
    db.data.settings.idleTimeoutMinutes = Math.max(0, Number(idleTimeoutMinutes) || 0);
  }

  db.save();

  res.json({ settings: db.data.settings, message: 'Settings saved successfully' });
});

// Reset database to seed
router.post('/reset', authenticate, requireAdmin, (req, res) => {
  db.resetToSeed();
  res.json({ message: 'Database reset to default seed state with initial services and barbers' });
});

export default router;
