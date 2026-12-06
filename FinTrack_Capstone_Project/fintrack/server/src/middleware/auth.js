const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');

// Token is read from the httpOnly cookie, or from "Authorization: Bearer <token>" (useful in Postman).
function getToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.token || null;
}

// protect: only logged-in users may continue. Attaches req.user.
async function protect(req, res, next) {
  const token = getToken(req);
  if (!token) return res.status(401).json({ message: 'Please log in to continue' });

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again' });
  }

  const user = await User.findById(payload.id);
  if (!user) return res.status(401).json({ message: 'Account no longer exists' });
  req.user = user;
  next();
}

// restrictTo('admin'): role-based access control, used after protect.
const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have permission to do this' });
  }
  next();
};

module.exports = { protect, restrictTo };
