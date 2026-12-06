import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { formatDate, formatMoney } from '../utils';
import ProgressBar from '../components/ProgressBar';
import Alert from '../components/Alert';

function GoalCard({ goal, money, onChange, onError }) {
  const [amount, setAmount] = useState('');
  const percent = Math.round((goal.savedAmount / goal.targetAmount) * 100);
  const done = percent >= 100;

  async function contribute(ev) {
    ev.preventDefault();
    if (!(Number(amount) > 0)) return onError('Enter an amount greater than 0');
    try { await api.post(`/goals/${goal._id}/contribute`, { amount: Number(amount) }); setAmount(''); onChange(); } catch (e) { onError(e.message); }
  }
  async function remove() {
    if (!window.confirm(`Delete the goal "${goal.name}"?`)) return;
    try { await api.del(`/goals/${goal._id}`); onChange(); } catch (e) { onError(e.message); }
  }

  return (
    <div className="card">
      <div className="row between">
        <h2>{goal.name}</h2>
        {done && <span className="badge ok">Completed 🎉</span>}
      </div>
      <ProgressBar percent={percent} status={done ? 'ok' : 'info'} />
      <div className="row between">
        <span>{money(goal.savedAmount)} of {money(goal.targetAmount)}</span>
        <strong>{percent}%</strong>
      </div>
      {goal.deadline && <p className="muted">Deadline: {formatDate(goal.deadline)}</p>}
      {!done && (
        <form className="row gap" onSubmit={contribute} noValidate>
          <input type="number" min="1" placeholder="Add savings" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount to add" />
          <button className="btn primary small">Add</button>
        </form>
      )}
      <button className="btn danger small" onClick={remove}>Delete</button>
    </div>
  );
}

export default function Goals() {
  const { user } = useAuth();
  const money = (n) => formatMoney(n, user.currency);
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState({ name: '', targetAmount: '', deadline: '' });
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/goals').then(setGoals).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function create(ev) {
    ev.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Give your goal a name');
    if (!(Number(form.targetAmount) > 0)) return setError('Enter a target amount greater than 0');
    try {
      await api.post('/goals', { name: form.name.trim(), targetAmount: Number(form.targetAmount), deadline: form.deadline || null });
      setForm({ name: '', targetAmount: '', deadline: '' });
      load();
    } catch (e) { setError(e.message); }
  }

  return (
    <div className="page">
      <div className="page-head"><div><h1>Savings goals</h1><p className="muted">Save towards something that matters.</p></div></div>
      <Alert>{error}</Alert>

      <form className="card inline-form" onSubmit={create} noValidate>
        <input placeholder="Goal name (e.g. New phone)" value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Goal name" />
        <input type="number" min="1" placeholder="Target amount" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} aria-label="Target amount" />
        <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} aria-label="Deadline (optional)" />
        <button className="btn primary">Create goal</button>
      </form>

      {goals.length === 0 ? (
        <div className="card"><p className="muted">No goals yet. Create your first one above.</p></div>
      ) : (
        <div className="grid-2">
          {goals.map((g) => <GoalCard key={g._id} goal={g} money={money} onChange={load} onError={setError} />)}
        </div>
      )}
    </div>
  );
}
