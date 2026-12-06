const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 30 },
    type: { type: String, enum: ['income', 'expense'], required: true },
    color: { type: String, default: '#6366f1' },
  },
  { timestamps: true }
);

// A user cannot have two categories with the same name and type.
categorySchema.index({ user: 1, name: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
