import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { PALETTE, currentMonth, formatDate, formatMoney, monthLabel } from '../utils';
import MonthPicker from '../components/MonthPicker';
import Alert from '../components/Alert';

export default function Dashboard() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const money = (n) => formatMoney(n, user.currency);

  useEffect(() => {
    setError('');
    Promise.all([
      api.get(`/analytics/summary?month=${month}`),
      api.get('/analytics/trend?months=6'),
      api.get(`/budgets?month=${month}`),
      api.get('/transactions?limit=5'),
      api.get('/categories'),
    ])
      .then(([s, t, b, r, c]) => {
        setSummary(s);
        setTrend(t.map((x) => ({ ...x, label: monthLabel(x.month) })));
        setBudgets(b.budgets);
        setRecent(r.items);
        setCategories(c);
      })
      .catch((e) => setError(e.message));
  }, [month]);

  const colorOf = (name, i) => categories.find((c) => c.name === name && c.type === 'expense')?.color || PALETTE[i % PALETTE.length];
  const alerts = budgets.filter((b) => b.status !== 'ok');

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(' ')[0]} 👋</h1>
          <p className="muted">Here is your money at a glance.</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>
      <Alert>{error}</Alert>

      {summary && (
        <>
          <div className="stats">
            <div className="stat"><span>Income</span><strong className="pos">{money(summary.income)}</strong></div>
            <div className="stat"><span>Expenses</span><strong className="neg">{money(summary.expense)}</strong></div>
            <div className="stat"><span>Balance</span><strong>{money(summary.balance)}</strong></div>
            <div className="stat"><span>Savings rate</span><strong>{summary.savingsRate}%</strong></div>
          </div>

          {alerts.length > 0 && (
            <div className="card">
              <h2>⚠️ Budget alerts</h2>
              <ul className="plain">
                {alerts.map((b) => (
                  <li key={b._id} className={b.status === 'exceeded' ? 'neg' : 'warn'}>
                    <strong>{b.category}</strong>:{' '}
                    {b.status === 'exceeded'
                      ? `over budget by ${money(-b.remaining)} (${b.percent}% used)`
                      : `${b.percent}% used, only ${money(b.remaining)} left`}
                  </li>
                ))}
              </ul>
              <Link to="/budgets">Manage budgets →</Link>
            </div>
          )}

          <div className="grid-2">
            <div className="card">
              <h2>Spending by category</h2>
              {summary.expenseByCategory.length === 0 ? (
                <p className="muted">No expenses in {monthLabel(month)} yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={summary.expenseByCategory} dataKey="total" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={2}>
                      {summary.expenseByCategory.map((c, i) => <Cell key={c.category} fill={colorOf(c.category, i)} />)}
                    </Pie>
                    <Tooltip formatter={(v) => money(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card">
              <h2>Last 6 months</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} width={55} />
                  <Tooltip formatter={(v) => money(v)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="row between">
              <h2>Recent transactions</h2>
              <Link to="/transactions">View all →</Link>
            </div>
            {recent.length === 0 ? (
              <p className="muted">No transactions yet. Add your first one from the Transactions page.</p>
            ) : (
              <ul className="plain list">
                {recent.map((t) => (
                  <li key={t._id} className="row between">
                    <div>
                      <strong>{t.title}</strong>
                      <small className="muted block">{t.category} · {formatDate(t.date)}</small>
                    </div>
                    <strong className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
