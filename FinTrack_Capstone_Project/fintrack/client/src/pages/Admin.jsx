import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { formatDate, formatMoney } from '../utils';
import Alert from '../components/Alert';

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api.get('/admin/stats'), api.get('/admin/users')])
      .then(([s, u]) => { setStats(s); setUsers(u); })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function remove(u) {
    if (!window.confirm(`Delete ${u.name} and ALL their data? This cannot be undone.`)) return;
    try { await api.del(`/admin/users/${u.id}`); load(); } catch (e) { setError(e.message); }
  }

  return (
    <div className="page">
      <div className="page-head"><div><h1>Admin panel</h1><p className="muted">Platform overview and user management.</p></div></div>
      <Alert>{error}</Alert>

      {stats && (
        <div className="stats">
          <div className="stat"><span>Users</span><strong>{stats.users}</strong></div>
          <div className="stat"><span>Transactions</span><strong>{stats.transactions}</strong></div>
          <div className="stat"><span>Total income</span><strong className="pos">{formatMoney(stats.totalIncome)}</strong></div>
          <div className="stat"><span>Total expenses</span><strong className="neg">{formatMoney(stats.totalExpense)}</strong></div>
        </div>
      )}

      <div className="card table-card">
        <h2>Users</h2>
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th className="num">Transactions</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td data-label="Name"><strong>{u.name}</strong></td>
                <td data-label="Email">{u.email}</td>
                <td data-label="Role"><span className={`chip ${u.role}`}>{u.role}</span></td>
                <td data-label="Joined">{formatDate(u.createdAt)}</td>
                <td data-label="Transactions" className="num">{u.transactionCount}</td>
                <td className="actions">
                  {u.role !== 'admin' && <button className="btn danger small" onClick={() => remove(u)}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
