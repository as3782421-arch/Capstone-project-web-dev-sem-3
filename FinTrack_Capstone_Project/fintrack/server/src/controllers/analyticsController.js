const Transaction = require('../models/Transaction');
const { currentMonth, monthRange, lastMonths } = require('../utils/dates');

const round = (n) => Math.round(n * 100) / 100;

// GET /api/analytics/summary?month=2026-12
// Totals for the month plus the expense split by category (for the pie chart).
exports.summary = async (req, res) => {
  const month = req.valid.month || currentMonth();
  const { start, end } = monthRange(month);
  const match = { user: req.user._id, date: { $gte: start, $lt: end } };

  const [totals, transactionCount, expenseByCategory] = await Promise.all([
    Transaction.aggregate([{ $match: match }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
    Transaction.countDocuments(match),
    Transaction.aggregate([
      { $match: { ...match, type: 'expense' } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
  ]);

  const totalOf = (type) => totals.find((t) => t._id === type)?.total || 0;
  const income = totalOf('income');
  const expense = totalOf('expense');

  res.json({
    month,
    income: round(income),
    expense: round(expense),
    balance: round(income - expense),
    savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : 0,
    transactionCount,
    expenseByCategory: expenseByCategory.map((c) => ({ category: c._id, total: round(c.total) })),
  });
};

// GET /api/analytics/trend?months=6
// Income vs expense for each of the last N months (for the bar chart).
exports.trend = async (req, res) => {
  const months = lastMonths(req.valid.months);
  const rows = await Transaction.find({
    user: req.user._id,
    date: { $gte: monthRange(months[0]).start, $lt: monthRange(months[months.length - 1]).end },
  }).select('type amount date');

  const data = Object.fromEntries(months.map((m) => [m, { month: m, income: 0, expense: 0 }]));
  for (const t of rows) {
    const bucket = data[t.date.toISOString().slice(0, 7)];
    if (bucket) bucket[t.type] += t.amount;
  }
  res.json(months.map((m) => ({ ...data[m], income: round(data[m].income), expense: round(data[m].expense) })));
};
