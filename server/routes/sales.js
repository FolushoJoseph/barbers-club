import express from 'express';
import { db, getShopById } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function formatTime(date) {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Generate sequential transaction ID
function generateTxId() {
  const existingIds = db.data.transactions
    .map(t => {
      const match = t.id.match(/BC-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(n => !isNaN(n));
  
  const max = existingIds.length > 0 ? Math.max(...existingIds) : 200;
  return `BC-${String(max + 1).padStart(6, '0')}`;
}

// List transactions
router.get('/', authenticate, (req, res) => {
  const {
    startDate,
    endDate,
    barberId,
    serviceId,
    paymentMethod,
    status,
    search,
    page = 1,
    limit = 50
  } = req.query;

  let list = db.data.transactions.filter(t => t.shopId === req.user.shopId);

  // RBAC: Barber can only view their own sales
  if (req.user.role !== 'admin') {
    list = list.filter(t => t.employeeId === req.user.id);
  } else if (barberId) {
    list = list.filter(t => t.employeeId === barberId);
  }

  // Date filters
  if (startDate) {
    list = list.filter(t => t.date >= startDate);
  }
  if (endDate) {
    list = list.filter(t => t.date <= endDate);
  }

  // Payment method filter
  if (paymentMethod && paymentMethod !== 'all') {
    list = list.filter(t => t.paymentMethod === paymentMethod);
  }

  // Status filter
  if (status && status !== 'all') {
    list = list.filter(t => t.status === status);
  }

  // Service filter
  if (serviceId && serviceId !== 'all') {
    list = list.filter(t => t.items.some(item => item.serviceId === serviceId));
  }

  // Search filter
  if (search) {
    const q = search.toLowerCase().trim();
    list = list.filter(t =>
      t.id.toLowerCase().includes(q) ||
      t.employeeName.toLowerCase().includes(q) ||
      t.items.some(i => i.serviceName.toLowerCase().includes(q)) ||
      t.paymentMethod.toLowerCase().includes(q)
    );
  }

  // Sort descending by date & time (newest first)
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const totalCount = list.length;
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const startIndex = (pageNum - 1) * limitNum;
  const paginatedList = list.slice(startIndex, startIndex + limitNum);

  res.json({
    sales: paginatedList,
    pagination: {
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(totalCount / limitNum)
    }
  });
});

// Get single transaction details
router.get('/:id', authenticate, (req, res) => {
  const tx = db.data.transactions.find(t => t.id === req.params.id && t.shopId === req.user.shopId);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  // Barber check
  if (req.user.role !== 'admin' && tx.employeeId !== req.user.id) {
    return res.status(403).json({ error: 'Access denied to this transaction' });
  }

  const logs = db.data.auditLogs.filter(l => l.shopId === req.user.shopId && l.transactionId === tx.id);

  res.json({ sale: tx, auditTrail: logs });
});

// Record a new sale
router.post('/', authenticate, (req, res) => {
  const {
    items,
    paymentMethod,
    barberId,
    overrideReason,
    idempotencyKey,
    customAmount
  } = req.body;

  // Idempotency check: prevent accidental double-tap submission
  if (idempotencyKey) {
    const existing = db.data.transactions.find(t => t.shopId === req.user.shopId && t.idempotencyKey === idempotencyKey);
    if (existing) {
      return res.status(200).json({
        sale: existing,
        isDuplicate: true,
        message: 'This sale was already recorded.'
      });
    }
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Select at least one service to record a sale' });
  }

  if (!paymentMethod || !['cash', 'transfer'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Valid payment method (cash or transfer) is required' });
  }

  // Determine assigned barber
  let assignedBarber = req.user;
  if (req.user.role === 'admin' && barberId) {
    const foundBarber = db.data.users.find(u => u.id === barberId && u.shopId === req.user.shopId);
    if (!foundBarber || foundBarber.status !== 'active') {
      return res.status(400).json({ error: 'Selected barber is invalid or inactive' });
    }
    assignedBarber = foundBarber;
  } else if (req.user.role !== 'admin' && barberId && barberId !== req.user.id) {
    // Non-admins cannot record on behalf of other employees
    return res.status(403).json({ error: 'Employees cannot record sales under another employee' });
  }

  // Validate items against current active services
  const processedItems = [];
  let calculatedTotal = 0;

  for (const item of items) {
    const srv = db.data.services.find(s => s.id === item.serviceId && s.shopId === req.user.shopId);
    if (!srv) {
      return res.status(400).json({ error: `Service "${item.serviceName || item.serviceId}" does not exist` });
    }

    const qty = parseInt(item.quantity, 10) || 1;
    // Server enforces price unless admin custom override with reason
    let unitPrice = srv.price;
    if (item.unitPrice !== undefined && item.unitPrice !== srv.price) {
      if (req.user.role === 'admin') {
        if (!overrideReason && !item.overrideReason) {
          return res.status(400).json({ error: 'Price overrides require a documented reason' });
        }
        unitPrice = Number(item.unitPrice);
      } else {
        // Barbers cannot modify prices silently
        unitPrice = srv.price;
      }
    }

    const lineTotal = unitPrice * qty;
    calculatedTotal += lineTotal;

    processedItems.push({
      serviceId: srv.id,
      serviceName: srv.name,
      unitPrice,
      quantity: qty,
      total: lineTotal
    });
  }

  // Allow adjusting the actual amount charged (e.g. negotiated price) before confirmation
  let finalTotal = calculatedTotal;
  if (customAmount !== undefined && customAmount !== null && customAmount !== '' && Number(customAmount) !== calculatedTotal) {
    const numericCustom = Number(customAmount);
    if (isNaN(numericCustom) || numericCustom < 0) {
      return res.status(400).json({ error: 'Enter a valid amount charged' });
    }
    finalTotal = numericCustom;
  }

  const now = new Date();
  const txId = generateTxId();
  const dateStr = formatDate(now);
  const timeStr = formatTime(now);

  const newSale = {
    id: txId,
    shopId: req.user.shopId,
    items: processedItems,
    totalAmount: finalTotal,
    employeeId: assignedBarber.id,
    employeeName: assignedBarber.name,
    paymentMethod,
    status: 'completed',
    date: dateStr,
    time: timeStr,
    createdAt: now.toISOString(),
    createdBy: req.user.name,
    createdById: req.user.id,
    lastModifiedAt: now.toISOString(),
    lastModifiedBy: req.user.name,
    overrideReason: overrideReason || null,
    voidReason: null,
    idempotencyKey: idempotencyKey || `auto-${txId}-${Date.now()}`
  };

  db.data.transactions.push(newSale);

  // Add initial audit log
  db.data.auditLogs.push({
    id: `aud-${txId}-${Date.now()}`,
    shopId: req.user.shopId,
    transactionId: txId,
    action: finalTotal !== calculatedTotal ? 'override' : 'create',
    previousValue: finalTotal !== calculatedTotal ? { listedAmount: calculatedTotal } : null,
    newValue: {
      totalAmount: finalTotal,
      paymentMethod,
      barber: assignedBarber.name,
      items: processedItems.map(i => `${i.serviceName} x${i.quantity} (₦${i.unitPrice})`).join(', ')
    },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: overrideReason || (finalTotal !== calculatedTotal ? 'Negotiated / adjusted price' : 'Sale recorded'),
    timestamp: now.toISOString()
  });

  db.save();

  res.status(201).json({
    sale: newSale,
    message: 'Sale recorded successfully'
  });
});

// Edit an existing transaction (Admin only, or within permitted rules)
router.put('/:id', authenticate, (req, res) => {
  const tx = db.data.transactions.find(t => t.id === req.params.id && t.shopId === req.user.shopId);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (tx.status === 'voided') {
    return res.status(400).json({ error: 'Cannot edit a voided transaction' });
  }

  // Non-admins cannot edit other employees' transactions or edit unless allowed
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only administrators can edit completed transactions' });
  }

  const { items, paymentMethod, barberId, reason, totalAmount } = req.body;

  if (!reason || reason.trim().length === 0) {
    return res.status(400).json({ error: 'A clear reason is required for editing a financial record' });
  }

  const previousSnapshot = {
    totalAmount: tx.totalAmount,
    paymentMethod: tx.paymentMethod,
    employeeName: tx.employeeName,
    items: [...tx.items]
  };

  if (barberId) {
    const barber = db.data.users.find(u => u.id === barberId && u.shopId === req.user.shopId);
    if (barber) {
      tx.employeeId = barber.id;
      tx.employeeName = barber.name;
    }
  }

  if (paymentMethod && ['cash', 'transfer'].includes(paymentMethod)) {
    tx.paymentMethod = paymentMethod;
  }

  if (items && Array.isArray(items) && items.length > 0) {
    tx.items = items;
    tx.totalAmount = items.reduce((sum, i) => sum + (Number(i.unitPrice) * Number(i.quantity)), 0);
  }

  if (totalAmount !== undefined) {
    tx.totalAmount = Number(totalAmount);
  }

  const now = new Date();
  tx.lastModifiedAt = now.toISOString();
  tx.lastModifiedBy = req.user.name;

  // Append audit trail
  db.data.auditLogs.push({
    id: `aud-${tx.id}-${Date.now()}`,
    shopId: req.user.shopId,
    transactionId: tx.id,
    action: 'edit',
    previousValue: previousSnapshot,
    newValue: {
      totalAmount: tx.totalAmount,
      paymentMethod: tx.paymentMethod,
      employeeName: tx.employeeName,
      items: tx.items
    },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: reason.trim(),
    timestamp: now.toISOString()
  });

  db.save();

  res.json({ sale: tx, message: 'Transaction updated successfully' });
});

// Void a transaction
router.post('/:id/void', authenticate, (req, res) => {
  const tx = db.data.transactions.find(t => t.id === req.params.id && t.shopId === req.user.shopId);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  if (tx.status === 'voided') {
    return res.status(400).json({ error: 'This transaction is already voided' });
  }

  const isOwnerOfSale = tx.employeeId === req.user.id || tx.createdById === req.user.id;
  if (req.user.role !== 'admin' && !isOwnerOfSale) {
    return res.status(403).json({ error: 'You can only void your own sales' });
  }

  if (req.user.role !== 'admin') {
    const shop = getShopById(db, req.user.shopId);
    const windowMins = Number(shop?.allowBarberVoidRecentMinutes ?? 0);
    if (windowMins <= 0) {
      return res.status(403).json({ error: 'Only the owner can void recorded sales' });
    }
    const elapsedMins = (Date.now() - new Date(tx.createdAt).getTime()) / 60000;
    if (elapsedMins > windowMins) {
      return res.status(403).json({
        error: `Void window (${windowMins} min) expired. Ask the owner to void this sale.`
      });
    }
  }

  const { reason } = req.body;
  if (!reason || reason.trim().length === 0) {
    return res.status(400).json({ error: 'A reason is required when voiding a transaction' });
  }

  const now = new Date();
  tx.status = 'voided';
  tx.voidReason = reason.trim();
  tx.voidedAt = now.toISOString();
  tx.voidedBy = req.user.name;
  tx.lastModifiedAt = now.toISOString();
  tx.lastModifiedBy = req.user.name;

  db.data.auditLogs.push({
    id: `aud-${tx.id}-${Date.now()}`,
    shopId: req.user.shopId,
    transactionId: tx.id,
    action: 'void',
    previousValue: { status: 'completed', totalAmount: tx.totalAmount },
    newValue: { status: 'voided' },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: reason.trim(),
    timestamp: now.toISOString()
  });

  db.save();

  res.json({
    sale: tx,
    message: `Transaction ${tx.id} has been voided. ₦${tx.totalAmount.toLocaleString()} removed from active sales totals.`
  });
});

// Restore a voided transaction (8-second undo window)
router.post('/:id/unvoid', authenticate, (req, res) => {
  const tx = db.data.transactions.find(t => t.id === req.params.id && t.shopId === req.user.shopId);
  if (!tx) {
    return res.status(404).json({ error: 'Transaction not found' });
  }
  if (tx.status !== 'voided') {
    return res.status(400).json({ error: 'Transaction is not voided' });
  }
  const isOwnerOfSale = tx.employeeId === req.user.id || tx.createdById === req.user.id;
  if (req.user.role !== 'admin' && !isOwnerOfSale) {
    return res.status(403).json({ error: 'You can only restore your own voided sales' });
  }

  const now = new Date();
  tx.status = 'completed';
  tx.voidReason = null;
  tx.voidedAt = null;
  tx.voidedBy = null;
  tx.lastModifiedAt = now.toISOString();
  tx.lastModifiedBy = req.user.name;

  db.data.auditLogs.push({
    id: `aud-${tx.id}-${Date.now()}`,
    shopId: req.user.shopId,
    transactionId: tx.id,
    action: 'edit',
    previousValue: { status: 'voided' },
    newValue: { status: 'completed' },
    changedBy: req.user.name,
    changedById: req.user.id,
    reason: 'Void undone within undo window',
    timestamp: now.toISOString()
  });

  db.save();
  res.json({ sale: tx, message: `Transaction ${tx.id} restored.` });
});

// Batch sync endpoint for offline transactions
router.post('/sync', authenticate, (req, res) => {
  const { queue } = req.body;
  if (!queue || !Array.isArray(queue) || queue.length === 0) {
    return res.status(400).json({ error: 'No queued transactions provided' });
  }

  const syncedSales = [];
  const errors = [];

  for (const item of queue) {
    try {
      if (item.idempotencyKey) {
        const existing = db.data.transactions.find(t => t.shopId === req.user.shopId && t.idempotencyKey === item.idempotencyKey);
        if (existing) {
          syncedSales.push({ ...existing, alreadySynced: true });
          continue;
        }
      }

      const txId = generateTxId();
      const now = new Date();
      const sale = {
        id: txId,
        shopId: req.user.shopId,
        items: item.items,
        totalAmount: Number(item.totalAmount),
        employeeId: req.user.id,
        employeeName: req.user.name,
        paymentMethod: item.paymentMethod,
        status: 'completed',
        date: item.date || formatDate(now),
        time: item.time || formatTime(now),
        createdAt: item.createdAt || now.toISOString(),
        createdBy: req.user.name,
        createdById: req.user.id,
        lastModifiedAt: now.toISOString(),
        lastModifiedBy: req.user.name,
        overrideReason: item.overrideReason || null,
        voidReason: null,
        idempotencyKey: item.idempotencyKey || `sync-${txId}-${Date.now()}`
      };

      db.data.transactions.push(sale);
      db.data.auditLogs.push({
        id: `aud-${txId}-${Date.now()}`,
        shopId: req.user.shopId,
        transactionId: txId,
        action: 'create',
        previousValue: null,
        newValue: { totalAmount: sale.totalAmount, paymentMethod: sale.paymentMethod },
        changedBy: req.user.name,
        changedById: req.user.id,
        reason: 'Synced from offline queue',
        timestamp: now.toISOString()
      });

      syncedSales.push(sale);
    } catch (err) {
      errors.push({ item, error: err.message });
    }
  }

  db.save();

  res.json({
    syncedCount: syncedSales.length,
    syncedSales,
    errors,
    message: `Successfully synchronized ${syncedSales.length} offline transactions.`
  });
});

export default router;
