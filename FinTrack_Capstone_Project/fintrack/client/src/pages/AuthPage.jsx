import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import Alert from '../components/Alert';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // Frontend validation (the server validates again).
  function validate() {
    const e = {};
    if (isRegister && form.name.trim().length < 2) e.name = 'Enter your name (at least 2 letters)';
    if (!EMAIL_RE.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      if (isRegister) await register(form.name.trim(), form.email, form.password);
      else await login(form.email, form.password);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="brand big">💰 FinTrack</div>
        <p className="muted">{isRegister ? 'Create your account to start tracking.' : 'Welcome back! Log in to continue.'}</p>
        <Alert>{serverError}</Alert>

        {isRegister && (
          <label className="field">
            <span>Name</span>
            <input value={form.name} onChange={set('name')} placeholder="Your name" autoComplete="name" />
            {errors.name && <em className="error">{errors.name}</em>}
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
          {errors.email && <em className="error">{errors.email}</em>}
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={form.password} onChange={set('password')} placeholder="At least 6 characters" autoComplete={isRegister ? 'new-password' : 'current-password'} />
          {errors.password && <em className="error">{errors.password}</em>}
        </label>

        <button className="btn primary block" disabled={busy}>{busy ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="muted center">
          {isRegister ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
