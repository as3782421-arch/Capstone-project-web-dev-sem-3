import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const links = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/transactions', label: 'Transactions', icon: '💸' },
  { to: '/budgets', label: 'Budgets', icon: '🎯' },
  { to: '/goals', label: 'Goals', icon: '🏆' },
  { to: '/categories', label: 'Categories', icon: '🏷️' },
];

// Page frame: sidebar on desktop, bottom tab bar on phones.
export default function Layout() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('theme') || 'light'; } catch { return 'light'; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch { /* storage not available */ }
  }, [theme]);

  const items = user.role === 'admin' ? [...links, { to: '/admin', label: 'Admin', icon: '🛡️' }] : links;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">💰 FinTrack</div>
        <nav>
          {items.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className="nav-link">
              <span className="nav-icon">{l.icon}</span>
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <strong>{user.name}</strong>
            <small>{user.email}{user.role === 'admin' && ' · admin'}</small>
          </div>
          <div className="row gap">
            <button className="btn ghost small" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
            </button>
            <button className="btn ghost small" onClick={logout}>Log out</button>
          </div>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div className="brand">💰 FinTrack</div>
          <div className="row gap">
            <button className="btn ghost small" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle theme">
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <button className="btn ghost small" onClick={logout}>Log out</button>
          </div>
        </header>
        <Outlet />
      </main>

      <nav className="tabbar">
        {items.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.to === '/'} className="tab">
            <span>{l.icon}</span>
            <small>{l.label}</small>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
