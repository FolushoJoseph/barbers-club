import { db } from '../db.js';

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.replace('Bearer ', '').trim();
  // We support direct user id or token
  const user = db.data.users.find(u => u.id === token || u.email === token);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: 'This employee account is deactivated' });
  }

  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrative privileges required for this action' });
  }
  next();
}
