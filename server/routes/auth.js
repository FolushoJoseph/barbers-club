import express from 'express';
import { db } from '../db.js';

const router = express.Router();

// List public active users for quick POS switch
router.get('/users', (req, res) => {
  const users = db.data.users.map(u => ({
    id: u.id,
    name: u.name,
    role: u.role,
    status: u.status,
    phone: u.phone
  }));
  res.json({ users });
});

// Login via PIN or user selection
router.post('/login', (req, res) => {
  const { pin, userId, email } = req.body;

  let user = null;

  if (userId) {
    user = db.data.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (pin && user.pin && user.pin !== pin) {
      return res.status(401).json({ error: 'Incorrect PIN entered' });
    }
  } else if (email) {
    user = db.data.users.find(u => u.email && u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (pin && user.pin && user.pin !== pin) {
      return res.status(401).json({ error: 'Incorrect PIN/password' });
    }
  } else if (pin) {
    user = db.data.users.find(u => u.pin === pin);
    if (!user) {
      return res.status(401).json({ error: 'No user matches this PIN' });
    }
  } else {
    return res.status(400).json({ error: 'Please enter a PIN or select an account' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: 'This employee account is deactivated. Contact admin.' });
  }

  res.json({
    token: user.id,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      phone: user.phone,
      commissionRate: user.commissionRate,
      commissionType: user.commissionType
    }
  });
});

// Get current logged-in user
router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const token = authHeader.replace('Bearer ', '').trim();
  const user = db.data.users.find(u => u.id === token);
  if (!user || user.status !== 'active') {
    return res.status(401).json({ error: 'Session expired or user deactivated' });
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      phone: user.phone,
      commissionRate: user.commissionRate,
      commissionType: user.commissionType
    }
  });
});

export default router;
