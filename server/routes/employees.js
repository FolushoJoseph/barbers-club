import express from 'express';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// List employees
router.get('/', authenticate, (req, res) => {
  // If barber requests, return safe list for UI selectors
  if (req.user.role !== 'admin') {
    const safeList = db.data.users
      .filter(u => u.status === 'active')
      .map(u => ({ id: u.id, name: u.name, role: u.role }));
    return res.json({ employees: safeList });
  }

  // Admin gets full details with performance aggregates
  const employees = db.data.users.map(u => {
    const barberSales = db.data.transactions.filter(t => t.employeeId === u.id && t.status === 'completed');
    const totalRevenue = barberSales.reduce((sum, t) => sum + t.totalAmount, 0);
    const salesCount = barberSales.length;
    const avgSale = salesCount > 0 ? Math.round(totalRevenue / salesCount) : 0;

    // Commission payout calculation
    let estimatedEarnings = 0;
    if (u.commissionType === 'percentage') {
      estimatedEarnings = Math.round((totalRevenue * (u.commissionRate || 0)) / 100);
    } else if (u.commissionType === 'fixed') {
      estimatedEarnings = salesCount * (u.commissionRate || 0);
    }

    return {
      ...u,
      salesCount,
      totalRevenue,
      avgSale,
      estimatedEarnings
    };
  });

  res.json({ employees });
});

// Add employee (Admin only)
router.post('/', authenticate, requireAdmin, (req, res) => {
  const {
    name,
    email,
    pin = '1234',
    phone = '',
    role = 'barber',
    commissionType = 'percentage',
    commissionRate = 40
  } = req.body;

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ error: 'Employee name is required' });
  }

  const existingCount = db.data.users.length;
  const newId = `usr-${role === 'admin' ? 'owner' : 'barber'}-${String(existingCount + 1).padStart(2, '0')}`;
  const now = new Date().toISOString();

  const newEmployee = {
    id: newId,
    name: name.trim(),
    email: email ? email.trim() : `${name.toLowerCase().replace(/\s+/g, '')}@barbersclub.com`,
    pin: pin.trim(),
    role: ['admin', 'barber'].includes(role) ? role : 'barber',
    status: 'active',
    phone: phone.trim(),
    commissionType: ['percentage', 'fixed'].includes(commissionType) ? commissionType : 'percentage',
    commissionRate: Number(commissionRate) || 0,
    createdAt: now
  };

  db.data.users.push(newEmployee);
  db.save();

  res.status(201).json({ employee: newEmployee, message: 'Employee added successfully' });
});

// Edit employee (Admin only)
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const user = db.data.users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const { name, email, pin, phone, role, commissionType, commissionRate, status } = req.body;

  if (name !== undefined) user.name = name.trim();
  if (email !== undefined) user.email = email.trim();
  if (pin !== undefined && pin.trim().length > 0) user.pin = pin.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (role !== undefined && ['admin', 'barber'].includes(role)) user.role = role;
  if (commissionType !== undefined && ['percentage', 'fixed'].includes(commissionType)) user.commissionType = commissionType;
  if (commissionRate !== undefined) user.commissionRate = Number(commissionRate);
  if (status !== undefined && ['active', 'inactive'].includes(status)) user.status = status;

  db.save();

  res.json({ employee: user, message: 'Employee details updated' });
});

// Toggle employee status (Admin only)
router.patch('/:id/status', authenticate, requireAdmin, (req, res) => {
  const user = db.data.users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const { status } = req.body;
  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ error: 'Status must be "active" or "inactive"' });
  }

  // Prevent deactivating all admins
  if (user.role === 'admin' && status === 'inactive') {
    const activeAdmins = db.data.users.filter(u => u.role === 'admin' && u.status === 'active');
    if (activeAdmins.length <= 1) {
      return res.status(400).json({ error: 'Cannot deactivate the sole active administrator account' });
    }
  }

  user.status = status;
  db.save();

  res.json({
    employee: user,
    message: `Employee "${user.name}" has been ${status === 'active' ? 'activated' : 'deactivated'}`
  });
});

// Get individual barber performance (for admin, or for barber viewing their own limited stats)
router.get('/:id/performance', authenticate, (req, res) => {
  // If barber, ensure they only view their own
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Access denied: cannot view other barbers\' performance' });
  }

  const user = db.data.users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Employee not found' });
  }

  const { startDate, endDate } = req.query;
  let sales = db.data.transactions.filter(t => t.employeeId === user.id && t.status === 'completed');

  if (startDate) sales = sales.filter(t => t.date >= startDate);
  if (endDate) sales = sales.filter(t => t.date <= endDate);

  const revenue = sales.reduce((sum, t) => sum + t.totalAmount, 0);
  const count = sales.length;
  const avgSale = count > 0 ? Math.round(revenue / count) : 0;

  // Service breakdown for this barber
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
    barber: {
      id: user.id,
      name: user.name,
      role: user.role,
      commissionRate: user.commissionRate,
      commissionType: user.commissionType
    },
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
