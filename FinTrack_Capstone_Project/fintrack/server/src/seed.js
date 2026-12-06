// Fills the database with a demo account so the dashboard has data for screenshots / the viva.
// Run:  npm run seed       Login:  demo@fintrack.com / demo123
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('./config');
const User = require('./models/User');
const Category = require('./models/Category');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const Goal = require('./models/Goal');
const defaultCategories = require('./utils/defaultCategories');
const { lastMonths, currentMonth } = require('./utils/dates');

const rand = (min, max) => Math.round(min + Math.random() * (max - min));

async function seed() {
  await mongoose.connect(config.mongoUri);
  const email = 'demo@fintrack.com';

  const old = await User.findOne({ email });
  if (old) {
    await Promise.all([Transaction, Category, Budget, Goal].map((M) => M.deleteMany({ user: old._id })));
    await old.deleteOne();
  }

  const user = await User.create({ name: 'Demo User', email, passwordHash: await bcrypt.hash('demo123', 10) });
  await Category.insertMany(defaultCategories.map((c) => ({ ...c, user: user._id })));

  const rows = [];
  for (const month of lastMonths(6)) {
    const day = (d) => new Date(`${month}-${String(d).padStart(2, '0')}T10:00:00Z`);
    rows.push({ title: 'Monthly salary', type: 'income', category: 'Salary', amount: 55000, date: day(1), paymentMethod: 'bank' });
    rows.push({ title: 'Freelance project', type: 'income', category: 'Freelance', amount: rand(4000, 12000), date: day(12), paymentMethod: 'upi' });
    rows.push({ title: 'House rent', type: 'expense', category: 'Rent', amount: 15000, date: day(2), paymentMethod: 'bank' });
    rows.push({ title: 'Groceries', type: 'expense', category: 'Food', amount: rand(3500, 6500), date: day(6), paymentMethod: 'upi' });
    rows.push({ title: 'Restaurant', type: 'expense', category: 'Food', amount: rand(800, 2500), date: day(15), paymentMethod: 'card' });
    rows.push({ title: 'Metro and fuel', type: 'expense', category: 'Transport', amount: rand(1500, 3000), date: day(8), paymentMethod: 'cash' });
    rows.push({ title: 'Electricity and internet', type: 'expense', category: 'Bills', amount: rand(2200, 3200), date: day(10), paymentMethod: 'bank' });
    rows.push({ title: 'Clothes', type: 'expense', category: 'Shopping', amount: rand(1500, 6000), date: day(18), paymentMethod: 'card' });
    rows.push({ title: 'Movie and games', type: 'expense', category: 'Entertainment', amount: rand(600, 2200), date: day(20), paymentMethod: 'upi' });
  }
  await Transaction.insertMany(rows.map((r) => ({ ...r, user: user._id })));

  const month = currentMonth();
  await Budget.insertMany([
    { month, category: 'Food', limit: 8000 },
    { month, category: 'Transport', limit: 3000 },
    { month, category: 'Shopping', limit: 3000 },
    { month, category: 'Entertainment', limit: 2500 },
  ].map((b) => ({ ...b, user: user._id })));

  await Goal.insertMany([
    { name: 'New laptop', targetAmount: 80000, savedAmount: 32000, deadline: new Date(Date.now() + 120 * 864e5) },
    { name: 'Goa trip', targetAmount: 25000, savedAmount: 24000 },
  ].map((g) => ({ ...g, user: user._id })));

  console.log(`Seeded demo account: ${email} / demo123  (${rows.length} transactions)`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
