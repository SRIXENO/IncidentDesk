import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Shield, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'engineer' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await register(form);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (email, password) => {
    setMode('login');
    setError('');
    setForm((prev) => ({ ...prev, email, password }));
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed — run `npm run seed` on server first');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand" style={{ marginBottom: '1.25rem' }}>
          <div className="brand-icon">
            <Activity size={18} />
          </div>
          <span>IncidentDesk</span>
        </div>

        <h1 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
          {mode === 'login' ? 'Sign in to Operations Console' : 'Create Team Account'}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.35rem' }}>
          DevOps Incident Tracking &amp; Root Cause Management
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="auth-role">Role</label>
                <select
                  id="auth-role"
                  className="select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="engineer">Engineer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Work Email</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              placeholder="admin@incidentdesk.dev"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          {mode === 'login' ? (
            <>
              New to the team?{' '}
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer' }}
                onClick={() => {
                  setError('');
                  setMode('register');
                }}
              >
                Register account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer' }}
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
              >
                Sign in
              </button>
            </>
          )}
        </div>

        <div className="demo-box">
          <strong>Quick Demo Sign-In (Seeded Accounts):</strong>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={submitting}
              onClick={() => handleDemoLogin('admin@incidentdesk.dev', 'Admin@123')}
            >
              <Shield size={13} /> Admin Demo
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={submitting}
              onClick={() => handleDemoLogin('engineer@incidentdesk.dev', 'Engineer@123')}
            >
              <Wrench size={13} /> Engineer Demo
            </button>
          </div>
          <div style={{ marginTop: '0.55rem' }}>
            Admin: <code>admin@incidentdesk.dev</code> / <code>Admin@123</code>
          </div>
          <div>
            Engineer: <code>engineer@incidentdesk.dev</code> / <code>Engineer@123</code>
          </div>
        </div>
      </div>
    </div>
  );
}
