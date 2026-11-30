import { db } from '../db.js';
import { verifyToken } from '../utils/security.js';

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.replace('Bearer ', '').trim();
  const decoded = verifyToken(token);
  if (!decoded || !decoded.sub) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  const user = db.data.users.find(u => u.id === decoded.sub);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  if ((user.tokenVersion || 1) !== (decoded.tv || 1)) {
    return res.status(401).json({ error: 'Session invalidated. Please sign in again.' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'This employee account is deactivated' });
  }

  if (user.status === 'locked') {
    return res.status(403).json({ error: 'Too many failed attempts. Ask the owner to unlock.' });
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
