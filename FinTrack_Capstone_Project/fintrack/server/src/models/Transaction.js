const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than 0'] },
    type: { type: String, enum: ['income', 'expense'], required: true },
    category: { type: String, required: true, trim: true }, // category name (kept as text for fast reports)
    date: { type: Date, required: true, default: Date.now },
    paymentMethod: { type: String, enum: ['cash', 'card', 'upi', 'bank', 'other'], default: 'cash' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
