const Category = require('../models/Category');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

// GET /api/categories
exports.list = async (req, res) => {
  res.json(await Category.find({ user: req.user._id }).sort({ type: 1, name: 1 }));
};

// POST /api/categories
exports.create = async (req, res) => {
  res.status(201).json(await Category.create({ ...req.body, user: req.user._id }));
};

// PUT /api/categories/:id  (renaming also updates old transactions and budgets)
exports.update = async (req, res) => {
  const existing = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!existing) return res.status(404).json({ message: 'Category not found' });
  if (existing.type !== req.body.type) {
    return res.status(400).json({ message: 'A category type cannot be changed. Create a new category instead' });
  }

  const oldName = existing.name;
  existing.set({ name: req.body.name, color: req.body.color });
  await existing.save();

  if (oldName !== existing.name) {
    await Transaction.updateMany({ user: req.user._id, type: existing.type, category: oldName }, { category: existing.name });
    if (existing.type === 'expense') {
      await Budget.updateMany({ user: req.user._id, category: oldName }, { category: existing.name });
    }
  }
  res.json(existing);
};

// DELETE /api/categories/:id  (blocked while transactions still use it)
exports.remove = async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!category) return res.status(404).json({ message: 'Category not found' });

  const inUse = await Transaction.exists({ user: req.user._id, type: category.type, category: category.name });
  if (inUse) return res.status(409).json({ message: 'This category is used by transactions. Move or delete them first' });

  await category.deleteOne();
  await Budget.deleteMany({ user: req.user._id, category: category.name });
  res.json({ message: 'Category deleted' });
};
