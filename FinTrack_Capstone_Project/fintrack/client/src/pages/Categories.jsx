import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import Alert from '../components/Alert';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', type: 'expense', color: '#6366f1' });
  const [editing, setEditing] = useState(null); // category being renamed
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/categories').then(setCategories).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function create(ev) {
    ev.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Category name is required');
    try { await api.post('/categories', { ...form, name: form.name.trim() }); setForm({ ...form, name: '' }); load(); } catch (e) { setError(e.message); }
  }

  async function saveEdit(ev) {
    ev.preventDefault();
    setError('');
    if (!editing.name.trim()) return setError('Category name is required');
    try {
      await api.put(`/categories/${editing._id}`, { name: editing.name.trim(), type: editing.type, color: editing.color });
      setEditing(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function remove(c) {
    if (!window.confirm(`Delete the category "${c.name}"?`)) return;
    setError('');
    try { await api.del(`/categories/${c._id}`); load(); } catch (e) { setError(e.message); }
  }

  const group = (type) => categories.filter((c) => c.type === type);

  return (
    <div className="page">
      <div className="page-head"><div><h1>Categories</h1><p className="muted">Organise your income and expenses your way.</p></div></div>
      <Alert>{error}</Alert>

      <form className="card inline-form" onSubmit={create} noValidate>
        <input placeholder="New category name" value={form.name} maxLength={30} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Category name" />
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} aria-label="Type">
          <option value="expense">Expense</option><option value="income">Income</option>
        </select>
        <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} aria-label="Colour" className="color-input" />
        <button className="btn primary">Add category</button>
      </form>

      <div className="grid-2">
        {['expense', 'income'].map((type) => (
          <div className="card" key={type}>
            <h2>{type === 'expense' ? 'Expense categories' : 'Income categories'}</h2>
            <ul className="plain list">
              {group(type).map((c) => (
                <li key={c._id} className="row between">
                  {editing?._id === c._id ? (
                    <form className="row gap grow" onSubmit={saveEdit}>
                      <input type="color" className="color-input" value={editing.color} onChange={(e) => setEditing({ ...editing, color: e.target.value })} aria-label="Colour" />
                      <input className="grow" value={editing.name} maxLength={30} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="Name" />
                      <button className="btn primary small">Save</button>
                      <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
                    </form>
                  ) : (
                    <>
                      <span className="row gap"><span className="dot" style={{ background: c.color }} />{c.name}</span>
                      <span className="row gap">
                        <button className="btn ghost small" onClick={() => setEditing(c)}>Rename</button>
                        <button className="btn danger small" onClick={() => remove(c)}>Delete</button>
                      </span>
                    </>
                  )}
                </li>
              ))}
              {group(type).length === 0 && <li className="muted">None yet.</li>}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
