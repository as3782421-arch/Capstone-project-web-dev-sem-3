const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const { currentMonth, monthRange } = require('../utils/dates');

// Adds "spent", "percent" and "status" to each budget. status: ok < 80% <= warning < 100% <= exceeded
async function withProgress(userId, month, budgets) {
  const { start, end } = monthRange(month);
  const spending = await Transaction.aggregate([
    { $match: { user: userId, type: 'expense', date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
  ]);
  const spentBy = Object.fromEntries(spending.map((s) => [s._id, s.total]));

  return budgets.map((b) => {
    const spent = spentBy[b.category] || 0;
    const percent = Math.round((spent / b.limit) * 100);
    const status = percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'ok';
    return { ...b.toJSON(), spent, remaining: b.limit - spent, percent, status };
  });
}

// GET /api/budgets?month=2026-12
exports.list = async (req, res) => {
  const month = req.valid.month || currentMonth();
  const budgets = await Budget.find({ user: req.user._id, month }).sort({ category: 1 });
  res.json({ month, budgets: await withProgress(req.user._id, month, budgets) });
};

// POST /api/budgets  (creating again for the same month + category updates the limit)
exports.upsert = async (req, res) => {
  const { month, category, limit } = req.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, month, category },
    { limit },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const [withStatus] = await withProgress(req.user._id, month, [budget]);
  res.status(201).json(withStatus);
};

// DELETE /api/budgets/:id
exports.remove = async (req, res) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!budget) return res.status(404).json({ message: 'Budget not found' });
  res.json({ message: 'Budget deleted' });
};
