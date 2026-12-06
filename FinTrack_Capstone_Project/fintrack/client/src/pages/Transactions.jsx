import { useCallback, useEffect, useState } from 'react';
import { api, toQuery } from '../api';
import { useAuth } from '../AuthContext';
import { formatDate, formatMoney, today } from '../utils';
import Modal from '../components/Modal';
import Alert from '../components/Alert';

const METHODS = ['cash', 'card', 'upi', 'bank', 'other'];
const emptyForm = { title: '', amount: '', type: 'expense', category: '', date: today(), paymentMethod: 'cash', note: '' };
const emptyFilters = { search: '', type: '', category: '', from: '', to: '', sort: 'date_desc' };

function TransactionForm({ initial, categories, onSaved, onClose }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const options = categories.filter((c) => c.type === form.type);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function setType(type) {
    const stillValid = categories.some((c) => c.type === type && c.name === form.category);
    setForm({ ...form, type, category: stillValid ? form.category : '' });
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!(Number(form.amount) > 0)) e.amount = 'Enter an amount greater than 0';
    if (!form.category) e.category = 'Choose a category';
    if (!form.date) e.date = 'Pick a date';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const body = { ...form, title: form.title.trim(), amount: Number(form.amount) };
      if (initial._id) await api.put(`/transactions/${initial._id}`, body);
      else await api.post('/transactions', body);
      onSaved();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Alert>{serverError}</Alert>
      <div className="segmented">
        <button type="button" className={form.type === 'expense' ? 'active expense' : ''} onClick={() => setType('expense')}>Expense</button>
        <button type="button" className={form.type === 'income' ? 'active income' : ''} onClick={() => setType('income')}>Income</button>
      </div>
      <label className="field"><span>Title</span>
        <input value={form.title} onChange={set('title')} maxLength={80} placeholder="e.g. Groceries" />
        {errors.title && <em className="error">{errors.title}</em>}
      </label>
      <div className="two-col">
        <label className="field"><span>Amount</span>
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.amount} onChange={set('amount')} placeholder="0.00" />
          {errors.amount && <em className="error">{errors.amount}</em>}
        </label>
        <label className="field"><span>Date</span>
          <input type="date" value={form.date} onChange={set('date')} />
          {errors.date && <em className="error">{errors.date}</em>}
        </label>
      </div>
      <div className="two-col">
        <label className="field"><span>Category</span>
          <select value={form.category} onChange={set('category')}>
            <option value="">Select...</option>
            {options.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
          </select>
          {errors.category && <em className="error">{errors.category}</em>}
        </label>
        <label className="field"><span>Payment method</span>
          <select value={form.paymentMethod} onChange={set('paymentMethod')}>
            {METHODS.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </label>
      </div>
      <label className="field"><span>Note (optional)</span>
        <textarea rows="2" maxLength={300} value={form.note} onChange={set('note')} />
      </label>
      <div className="row gap end">
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={busy}>{busy ? 'Saving...' : initial._id ? 'Save changes' : 'Add transaction'}</button>
      </div>
    </form>
  );
}

export default function Transactions() {
  const { user } = useAuth();
  const money = (n) => formatMoney(n, user.currency);
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null); // null = closed, object = open form
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const query = { ...filters, page, limit: 10 };

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/transactions${toQuery(query)}`)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(query)]);

  useEffect(load, [load]);
  useEffect(() => { api.get('/categories').then(setCategories).catch((e) => setError(e.message)); }, []);

  const setFilter = (field) => (e) => { setFilters({ ...filters, [field]: e.target.value }); setPage(1); };

  async function remove(t) {
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    try { await api.del(`/transactions/${t._id}`); load(); } catch (e) { setError(e.message); }
  }

  const edit = (t) => setEditing({ ...t, amount: String(t.amount), date: t.date.slice(0, 10) });
  const { page: _p, limit: _l, ...exportFilters } = query;

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Transactions</h1><p className="muted">{data.total} record{data.total === 1 ? '' : 's'} found</p></div>
        <div className="row gap">
          <a className="btn ghost" href={`/api/transactions/export${toQuery(exportFilters)}`}>⬇ Export CSV</a>
          <button className="btn primary" onClick={() => setEditing(emptyForm)}>+ Add</button>
        </div>
      </div>
      <Alert>{error}</Alert>

      <div className="card filters">
        <input placeholder="Search title or note..." value={filters.search} onChange={setFilter('search')} />
        <select value={filters.type} onChange={setFilter('type')}>
          <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
        </select>
        <select value={filters.category} onChange={setFilter('category')}>
          <option value="">All categories</option>
          {[...new Set(categories.map((c) => c.name))].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={setFilter('from')} aria-label="From date" />
        <input type="date" value={filters.to} onChange={setFilter('to')} aria-label="To date" />
        <select value={filters.sort} onChange={setFilter('sort')}>
          <option value="date_desc">Newest first</option><option value="date_asc">Oldest first</option>
          <option value="amount_desc">Highest amount</option><option value="amount_asc">Lowest amount</option>
        </select>
        <button className="btn ghost" onClick={() => { setFilters(emptyFilters); setPage(1); }}>Reset</button>
      </div>

      <div className="card table-card">
        {loading ? <p className="muted">Loading...</p> : data.items.length === 0 ? (
          <p className="muted">No transactions match. Try changing the filters or add a new one.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Method</th><th className="num">Amount</th><th /></tr></thead>
            <tbody>
              {data.items.map((t) => (
                <tr key={t._id}>
                  <td data-label="Date">{formatDate(t.date)}</td>
                  <td data-label="Title"><strong>{t.title}</strong>{t.note && <small className="muted block">{t.note}</small>}</td>
                  <td data-label="Category"><span className="chip">{t.category}</span></td>
                  <td data-label="Method">{t.paymentMethod.toUpperCase()}</td>
                  <td data-label="Amount" className={`num ${t.type === 'income' ? 'pos' : 'neg'}`}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                  <td className="actions">
                    <button className="btn ghost small" onClick={() => edit(t)}>Edit</button>
                    <button className="btn danger small" onClick={() => remove(t)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data.pages > 1 && (
        <div className="row gap center-row">
          <button className="btn ghost small" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
          <span className="muted">Page {page} of {data.pages}</span>
          <button className="btn ghost small" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}

      {editing && (
        <Modal title={editing._id ? 'Edit transaction' : 'Add transaction'} onClose={() => setEditing(null)}>
          <TransactionForm initial={editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
        </Modal>
      )}
    </div>
  );
}
