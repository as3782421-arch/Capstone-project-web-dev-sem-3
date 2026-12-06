const Transaction = require('../models/Transaction');
const { toCsv } = require('../utils/csv');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = {
  date_desc: { date: -1, _id: -1 },
  date_asc: { date: 1, _id: 1 },
  amount_desc: { amount: -1 },
  amount_asc: { amount: 1 },
};

// Builds the MongoDB filter from the query string, always limited to the logged-in user.
function buildFilter(userId, q) {
  const filter = { user: userId };
  if (q.type) filter.type = q.type;
  if (q.category) filter.category = q.category;
  if (q.from || q.to) {
    filter.date = {};
    if (q.from) filter.date.$gte = q.from;
    if (q.to) filter.date.$lte = q.to;
  }
  if (q.search) {
    const re = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: re }, { note: re }];
  }
  return filter;
}

// GET /api/transactions
exports.list = async (req, res) => {
  const q = req.valid;
  const filter = buildFilter(req.user._id, q);
  const [items, total] = await Promise.all([
    Transaction.find(filter).sort(SORTS[q.sort]).skip((q.page - 1) * q.limit).limit(q.limit),
    Transaction.countDocuments(filter),
  ]);
  res.json({ items, total, page: q.page, pages: Math.max(1, Math.ceil(total / q.limit)) });
};

// GET /api/transactions/export  (extra feature: download as CSV)
exports.exportCsv = async (req, res) => {
  const rows = await Transaction.find(buildFilter(req.user._id, req.valid)).sort(SORTS.date_desc).limit(5000);
  const csv = toCsv(rows, [
    { label: 'Date', value: (t) => t.date.toISOString().slice(0, 10) },
    { label: 'Title', value: (t) => t.title },
    { label: 'Type', value: (t) => t.type },
    { label: 'Category', value: (t) => t.category },
    { label: 'Amount', value: (t) => t.amount },
    { label: 'Payment Method', value: (t) => t.paymentMethod },
    { label: 'Note', value: (t) => t.note },
  ]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
  res.send(csv);
};

// POST /api/transactions
exports.create = async (req, res) => {
  const transaction = await Transaction.create({ ...req.body, user: req.user._id });
  res.status(201).json(transaction);
};

// GET /api/transactions/:id
exports.getOne = async (req, res) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  res.json(transaction);
};

// PUT /api/transactions/:id
exports.update = async (req, res) => {
  const transaction = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, {
    new: true,
    runValidators: true,
  });
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  res.json(transaction);
};

// DELETE /api/transactions/:id
exports.remove = async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ message: 'Transaction deleted' });
};
