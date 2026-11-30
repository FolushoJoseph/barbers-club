import express from 'express';
import { db, getShopById } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function formatSettings(shop) {
  return {
    shopId: shop.id,
    shopCode: shop.code,
    shopName: shop.name || shop.shopName || "Barber's Club",
    currency: shop.currency || '₦',
    defaultCommissionRate: shop.defaultCommissionRate ?? 40,
    requireOverrideReason: shop.requireOverrideReason ?? true,
    allowBarberVoidRecentMinutes: shop.allowBarberVoidRecentMinutes ?? 15,
    idleTimeoutMinutes: shop.idleTimeoutMinutes ?? 5
  };
}

router.get('/', authenticate, (req, res) => {
  const shop = getShopById(db, req.user.shopId);
  res.json({ settings: formatSettings(shop) });
});

router.put('/', authenticate, requireAdmin, (req, res) => {
  const shop = getShopById(db, req.user.shopId);
  const {
    shopName,
    currency,
    defaultCommissionRate,
    requireOverrideReason,
    allowBarberVoidRecentMinutes,
    idleTimeoutMinutes
  } = req.body;

  if (shopName) {
    shop.name = shopName.trim();
    shop.shopName = shopName.trim();
  }
  if (currency) shop.currency = currency.trim();
  if (defaultCommissionRate !== undefined) shop.defaultCommissionRate = Number(defaultCommissionRate);
  if (requireOverrideReason !== undefined) shop.requireOverrideReason = Boolean(requireOverrideReason);
  if (allowBarberVoidRecentMinutes !== undefined) {
    shop.allowBarberVoidRecentMinutes = Math.max(0, Number(allowBarberVoidRecentMinutes) || 0);
  }
  if (idleTimeoutMinutes !== undefined) {
    shop.idleTimeoutMinutes = Math.max(0, Number(idleTimeoutMinutes) || 0);
  }

  db.save();

  res.json({ settings: formatSettings(shop), message: 'Settings saved successfully' });
});

// Reset database to seed
router.post('/reset', authenticate, requireAdmin, (req, res) => {
  db.resetToSeed();
  res.json({ message: 'Database reset to default seed state with initial services and barbers' });
});

export default router;
