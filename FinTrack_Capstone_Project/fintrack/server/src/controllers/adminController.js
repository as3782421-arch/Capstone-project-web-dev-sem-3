const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Category = require('../models/Category');
const Budget = require('../models/Budget');
const Goal = require('../models/Goal');

// GET /api/admin/stats
exports.stats = async (req, res) => {
  const [users, transactions, totals] = await Promise.all([
    User.countDocuments(),
    Transaction.countDocuments(),
    Transaction.aggregate([{ $group: { _id: '$type', total: { $sum: '$amount' } } }]),
  ]);
  const sum = (type) => totals.find((t) => t._id === type)?.total || 0;
  res.json({ users, transactions, totalIncome: sum('income'), totalExpense: sum('expense') });
};

// GET /api/admin/users  (each user with how many transactions they have)
exports.listUsers = async (req, res) => {
  const [users, counts] = await Promise.all([
    User.find().sort({ createdAt: -1 }),
    Transaction.aggregate([{ $group: { _id: '$user', count: { $sum: 1 } } }]),
  ]);
  const countOf = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json(users.map((u) => ({ ...u.toJSON(), transactionCount: countOf[String(u._id)] || 0 })));
};

// DELETE /api/admin/users/:id  (also removes everything that user owns)
exports.deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be deleted here' });

  await Promise.all([
    Transaction.deleteMany({ user: user._id }),
    Category.deleteMany({ user: user._id }),
    Budget.deleteMany({ user: user._id }),
    Goal.deleteMany({ user: user._id }),
  ]);
  await user.deleteOne();
  res.json({ message: 'User and all their data deleted' });
};
