import express from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// List all services for the current shop
router.get('/', authenticate, (req, res) => {
  const { activeOnly } = req.query;
  let services = db.data.services.filter(s => s.shopId === req.user.shopId);
  if (activeOnly === 'true') {
    services = services.filter(s => s.status === 'active');
  }
  res.json({ services });
});

// Add new service (Admin only)
router.post('/', authenticate, requireAdmin, (req, res) => {
  const { name, price, category = 'cut', description = '' } = req.body;

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ error: 'Service name is required' });
  }

  const numericPrice = Number(price);
  if (isNaN(numericPrice) || numericPrice < 0) {
    return res.status(400).json({ error: 'Valid non-negative price is required' });
  }

  const newId = `srv-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  const newService = {
    id: newId,
    shopId: req.user.shopId,
    name: name.trim(),
    price: numericPrice,
    category,
    description: description.trim(),
    status: 'active',
    createdAt: now,
    updatedAt: now
  };

  db.data.services.push(newService);
  db.save();

  res.status(201).json({ service: newService, message: 'Service added successfully' });
});

// Edit service details or price (Admin only)
// Note: Updating price NEVER alters historical transactions
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const srv = db.data.services.find(s => s.id === req.params.id && s.shopId === req.user.shopId);
  if (!srv) {
    return res.status(404).json({ error: 'Service not found' });
  }

  const { name, price, category, description, status } = req.body;

  if (name !== undefined) {
    if (!name.trim()) return res.status(400).json({ error: 'Service name cannot be empty' });
    srv.name = name.trim();
  }

  if (price !== undefined) {
    const numericPrice = Number(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ error: 'Valid price is required' });
    }
    srv.price = numericPrice;
  }

  if (category !== undefined) srv.category = category;
  if (description !== undefined) srv.description = description.trim();
  if (status !== undefined && ['active', 'inactive'].includes(status)) srv.status = status;

  srv.updatedAt = new Date().toISOString();
  db.save();

  res.json({ service: srv, message: 'Service updated successfully' });
});

// Toggle status (activate/deactivate)
router.patch('/:id/status', authenticate, requireAdmin, (req, res) => {
  const srv = db.data.services.find(s => s.id === req.params.id && s.shopId === req.user.shopId);
  if (!srv) {
    return res.status(404).json({ error: 'Service not found' });
  }

  const { status } = req.body;
  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ error: 'Status must be "active" or "inactive"' });
  }

  srv.status = status;
  srv.updatedAt = new Date().toISOString();
  db.save();

  res.json({
    service: srv,
    message: `Service "${srv.name}" ${status === 'active' ? 'reactivated' : 'deactivated'} successfully`
  });
});

export default router;
