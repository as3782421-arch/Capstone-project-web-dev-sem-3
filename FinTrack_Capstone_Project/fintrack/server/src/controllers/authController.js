const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const Category = require('../models/Category');
const defaultCategories = require('../utils/defaultCategories');

const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read this cookie (protects against XSS)
  sameSite: 'lax',
  secure: config.isProduction, // HTTPS only when deployed
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function sendToken(res, user, status = 200) {
  const token = jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.cookie('token', token, cookieOptions);
  res.status(status).json({ user, token });
}

// POST /api/auth/register
exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists' });

  const passwordHash = await bcrypt.hash(password, 10);
  const role = email === config.adminEmail ? 'admin' : 'user';
  const user = await User.create({ name, email, passwordHash, role });
  await Category.insertMany(defaultCategories.map((c) => ({ ...c, user: user._id })));

  sendToken(res, user, 201);
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ message: 'Invalid email or password' });
  sendToken(res, user);
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out' });
};

// GET /api/auth/me
exports.me = (req, res) => res.json({ user: req.user });
