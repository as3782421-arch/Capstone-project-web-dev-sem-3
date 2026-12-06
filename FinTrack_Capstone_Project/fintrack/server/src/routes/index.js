const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const auth = require('../controllers/authController');
const tx = require('../controllers/transactionController');
const cat = require('../controllers/categoryController');
const budget = require('../controllers/budgetController');
const goal = require('../controllers/goalController');
const analytics = require('../controllers/analyticsController');
const admin = require('../controllers/adminController');

const router = express.Router();

// Slow down password guessing on login/register.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimit,
  message: { message: 'Too many attempts. Please try again later' },
});

router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// ---- Authentication ----
router.post('/auth/register', authLimiter, validate(v.register), auth.register);
router.post('/auth/login', authLimiter, validate(v.login), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', protect, auth.me);

// Everything below needs a logged-in user.
router.use(protect);

// ---- Transactions ----
router.get('/transactions', validate(v.transactionQuery, 'query'), tx.list);
router.get('/transactions/export', validate(v.transactionQuery, 'query'), tx.exportCsv);
router.post('/transactions', validate(v.transaction), tx.create);
router.get('/transactions/:id', tx.getOne);
router.put('/transactions/:id', validate(v.transaction), tx.update);
router.delete('/transactions/:id', tx.remove);

// ---- Categories ----
router.get('/categories', cat.list);
router.post('/categories', validate(v.category), cat.create);
router.put('/categories/:id', validate(v.category), cat.update);
router.delete('/categories/:id', cat.remove);

// ---- Budgets ----
router.get('/budgets', validate(v.monthQuery, 'query'), budget.list);
router.post('/budgets', validate(v.budget), budget.upsert);
router.delete('/budgets/:id', budget.remove);

// ---- Savings goals ----
router.get('/goals', goal.list);
router.post('/goals', validate(v.goal), goal.create);
router.put('/goals/:id', validate(v.goal), goal.update);
router.post('/goals/:id/contribute', validate(v.contribution), goal.contribute);
router.delete('/goals/:id', goal.remove);

// ---- Analytics ----
router.get('/analytics/summary', validate(v.monthQuery, 'query'), analytics.summary);
router.get('/analytics/trend', validate(v.trendQuery, 'query'), analytics.trend);

// ---- Admin only (role-based access control) ----
router.get('/admin/stats', restrictTo('admin'), admin.stats);
router.get('/admin/users', restrictTo('admin'), admin.listUsers);
router.delete('/admin/users/:id', restrictTo('admin'), admin.deleteUser);

module.exports = router;
