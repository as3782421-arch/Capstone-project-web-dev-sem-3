// All input rules for the API, written with zod.
const { z } = require('zod');
const { MONTH_RE } = require('./utils/dates');

const type = z.enum(['income', 'expense'], { message: 'Type must be income or expense' });
const money = (label) =>
  z.coerce.number({ message: `${label} must be a number` }).positive(`${label} must be greater than 0`).max(1e9, `${label} is too large`);
const month = z.string().regex(MONTH_RE, 'Month must look like 2026-12');
const date = z.coerce.date({ message: 'Enter a valid date' });
const text = (label, max) => z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long (max ${max})`);

const register = z.object({
  name: text('Name', 60),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const login = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const transaction = z.object({
  title: text('Title', 80),
  amount: money('Amount'),
  type,
  category: text('Category', 30),
  date: date.default(() => new Date()),
  paymentMethod: z.enum(['cash', 'card', 'upi', 'bank', 'other']).default('cash'),
  note: z.string().trim().max(300).default(''),
});

const transactionQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  type: type.optional(),
  category: z.string().trim().optional(),
  search: z.string().trim().max(50).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sort: z.enum(['date_desc', 'date_asc', 'amount_desc', 'amount_asc']).default('date_desc'),
});

const category = z.object({
  name: text('Name', 30),
  type,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color must look like #22aa55').default('#6366f1'),
});

const budget = z.object({
  month,
  category: text('Category', 30),
  limit: money('Limit'),
});

const goal = z.object({
  name: text('Goal name', 60),
  targetAmount: money('Target'),
  deadline: z.coerce.date().optional().nullable(),
});

const contribution = z.object({ amount: money('Amount') });

const monthQuery = z.object({ month: month.optional() });
const trendQuery = z.object({ months: z.coerce.number().int().min(2).max(12).default(6) });

module.exports = { register, login, transaction, transactionQuery, category, budget, goal, contribution, monthQuery, trendQuery };
