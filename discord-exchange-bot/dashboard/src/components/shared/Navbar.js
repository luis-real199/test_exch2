import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav style={styles.nav}>
      <div className="container" style={styles.inner}>
        <div style={styles.left}>
          <Link to="/" style={styles.logo}>
            <span style={styles.logoIcon}>◆</span>
            <span style={styles.logoText}>Exchange</span>
          </Link>
          <div style={styles.links}>
            <Link to="/" style={{
              ...styles.link,
              ...(isActive('/') ? styles.linkActive : {}),
            }}>Dashboard</Link>
            <Link to="/transactions" style={{
              ...styles.link,
              ...(isActive('/transactions') ? styles.linkActive : {}),
            }}>Transactions</Link>
            {user?.isAdmin && (
              <Link to="/admin" style={{
                ...styles.link,
                ...(isActive('/admin') ? styles.linkActive : {}),
              }}>Admin Panel</Link>
            )}
          </div>
        </div>
        <div style={styles.right}>
          <div style={styles.userInfo}>
            <span style={styles.username}>{user?.username}</span>
            {user?.isAdmin && <span className="badge badge-red">Admin</span>}
            {user?.isExchanger && <span className="badge badge-yellow">Exchanger</span>}
          </div>
          <button onClick={logout} className="btn btn-ghost" style={{ fontSize: 13 }}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    background: 'var(--bg-secondary)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    backdropFilter: 'blur(12px)',
  },
  inner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 72,
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: 40,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    textDecoration: 'none',
  },
  logoIcon: {
    color: 'var(--red-primary)',
    fontSize: 24,
  },
  logoText: {
    color: 'var(--text-primary)',
    fontSize: 20,
    fontWeight: 800,
    letterSpacing: '-0.5px',
  },
  links: {
    display: 'flex',
    gap: 8,
  },
  link: {
    padding: '8px 16px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    textDecoration: 'none',
    transition: 'all 0.2s',
  },
  linkActive: {
    color: 'var(--text-primary)',
    background: 'var(--bg-card)',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  username: {
    fontSize: 14,
    fontWeight: 600,
  },
};
