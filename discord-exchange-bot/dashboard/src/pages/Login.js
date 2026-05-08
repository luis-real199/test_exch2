import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [discordId, setDiscordId] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!discordId.trim()) return setError('Discord ID is required');
    setLoading(true);
    setError('');
    try {
      await login(discordId.trim(), username.trim() || 'User');
      navigate('/');
    } catch {
      setError('Login failed. Check your Discord ID.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logoIcon}>◆</div>
          <h1 style={styles.title}>Exchange Dashboard</h1>
          <p style={styles.subtitle}>Login with your Discord ID to continue</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {error && <div style={styles.error}>{error}</div>}

          <div style={styles.field}>
            <label style={styles.label}>Discord ID</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. 123456789012345678"
              value={discordId}
              onChange={e => setDiscordId(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Username (optional)</label>
            <input
              className="input"
              type="text"
              placeholder="Your username"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={styles.submitBtn}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={styles.footer}>
          Get your Discord ID by enabling Developer Mode in Discord settings
        </p>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(circle at 50% 0%, rgba(255,0,51,0.08) 0%, var(--bg-primary) 50%)',
  },
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 16,
    padding: 40,
    width: '100%',
    maxWidth: 420,
    boxShadow: 'var(--shadow)',
  },
  header: {
    textAlign: 'center',
    marginBottom: 32,
  },
  logoIcon: {
    color: 'var(--red-primary)',
    fontSize: 40,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 800,
    marginBottom: 8,
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: 14,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  error: {
    padding: '10px 14px',
    background: 'var(--red-dim)',
    border: '1px solid rgba(255,0,51,0.3)',
    borderRadius: 8,
    color: 'var(--red-primary)',
    fontSize: 13,
  },
  submitBtn: {
    width: '100%',
    justifyContent: 'center',
    padding: '12px 20px',
    fontSize: 15,
    marginTop: 4,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: 'var(--text-muted)',
    marginTop: 24,
  },
};
