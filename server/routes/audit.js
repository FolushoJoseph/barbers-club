import express from 'express';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// List audit trail records (Admin only)
router.get('/', authenticate, requireAdmin, (req, res) => {
  const { transactionId, action, limit = 100 } = req.query;

  let list = db.data.auditLogs.filter(l => l.shopId === req.user.shopId);

  if (transactionId) {
    list = list.filter(l => l.transactionId === transactionId);
  }
  if (action && action !== 'all') {
    list = list.filter(l => l.action === action);
  }

  // Sort newest first
  list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  res.json({
    auditLogs: list.slice(0, parseInt(limit, 10)),
    totalCount: list.length
  });
});

export default router;
