import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { currentMonth, formatMoney, monthLabel } from '../utils';
import MonthPicker from '../components/MonthPicker';
import ProgressBar from '../components/ProgressBar';
import Alert from '../components/Alert';

const STATUS_TEXT = { ok: 'On track', warning: 'Almost at the limit', exceeded: 'Over budget' };

export default function Budgets() {
  const { user } = useAuth();
  const money = (n) => formatMoney(n, user.currency);
  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ category: '', limit: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    api.get(`/budgets?month=${month}`).then((d) => setBudgets(d.budgets)).catch((e) => setError(e.message));
  }, [month]);

  useEffect(load, [load]);
  useEffect(() => {
    api.get('/categories').then((c) => setCategories(c.filter((x) => x.type === 'expense'))).catch((e) => setError(e.message));
  }, []);

  async function save(ev) {
    ev.preventDefault();
    setError(''); setMessage('');
    if (!form.category) return setError('Choose a category');
    if (!(Number(form.limit) > 0)) return setError('Enter a limit greater than 0');
    try {
      await api.post('/budgets', { month, category: form.category, limit: Number(form.limit) });
      setMessage(`Budget saved for ${form.category}`);
      setForm({ category: '', limit: '' });
      load();
    } catch (e) { setError(e.message); }
  }

  async function remove(b) {
    if (!window.confirm(`Delete the ${b.category} budget?`)) return;
    try { await api.del(`/budgets/${b._id}`); load(); } catch (e) { setError(e.message); }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Monthly budgets</h1><p className="muted">Set a limit per category and watch your spending for {monthLabel(month)}.</p></div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>
      <Alert>{error}</Alert>
      <Alert type="success">{message}</Alert>

      <form className="card inline-form" onSubmit={save} noValidate>
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} aria-label="Category">
          <option value="">Category...</option>
          {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        <input type="number" min="1" placeholder="Monthly limit" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} aria-label="Limit" />
        <button className="btn primary">Set budget</button>
      </form>

      {budgets.length === 0 ? (
        <div className="card"><p className="muted">No budgets for this month yet. Set one above to get spending alerts.</p></div>
      ) : (
        <div className="grid-2">
          {budgets.map((b) => (
            <div className="card" key={b._id}>
              <div className="row between">
                <h2>{b.category}</h2>
                <span className={`badge ${b.status}`}>{STATUS_TEXT[b.status]}</span>
              </div>
              <ProgressBar percent={b.percent} status={b.status} />
              <div className="row between">
                <span>{money(b.spent)} spent of {money(b.limit)}</span>
                <strong>{b.percent}%</strong>
              </div>
              <p className={b.remaining < 0 ? 'neg' : 'muted'}>
                {b.remaining < 0 ? `Over by ${money(-b.remaining)}` : `${money(b.remaining)} remaining`}
              </p>
              <button className="btn danger small" onClick={() => remove(b)}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
