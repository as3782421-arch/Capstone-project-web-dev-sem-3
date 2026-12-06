const Goal = require('../models/Goal');

// GET /api/goals
exports.list = async (req, res) => res.json(await Goal.find({ user: req.user._id }).sort({ createdAt: -1 }));

// POST /api/goals
exports.create = async (req, res) => {
  res.status(201).json(await Goal.create({ ...req.body, user: req.user._id }));
};

// PUT /api/goals/:id
exports.update = async (req, res) => {
  const goal = await Goal.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, { new: true, runValidators: true });
  if (!goal) return res.status(404).json({ message: 'Goal not found' });
  res.json(goal);
};

// POST /api/goals/:id/contribute  (add money towards a goal)
exports.contribute = async (req, res) => {
  const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
  if (!goal) return res.status(404).json({ message: 'Goal not found' });
  goal.savedAmount = Math.min(goal.targetAmount, goal.savedAmount + req.body.amount);
  await goal.save();
  res.json(goal);
};

// DELETE /api/goals/:id
exports.remove = async (req, res) => {
  const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!goal) return res.status(404).json({ message: 'Goal not found' });
  res.json({ message: 'Goal deleted' });
};
