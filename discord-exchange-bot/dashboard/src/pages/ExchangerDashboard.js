import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function ExchangerDashboard() {
  const { user, api } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [walletRes, txRes] = await Promise.all([
          api.get('/api/user/wallet'),
          api.get('/api/user/transactions?limit=10'),
        ]);
        setWallet(walletRes.data);
        setTransactions(txRes.data);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [api]);

  if (loading) return <div className="page container loading">Loading dashboard...</div>;

  return (
    <div className="page container fade-in">
      <div style={styles.header}>
        <h1 style={styles.title}>Welcome back, {user?.username}</h1>
        <p className="text-secondary">Manage your wallet and view recent activity</p>
      </div>

      <div className="grid grid-4" style={{ marginTop: 24 }}>
        <StatCard label="Credit Balance" value={wallet?.credits?.toFixed(2) || '0.00'} suffix="credits" />
        <StatCard label="LTC Balance" value={wallet?.ltcBalance?.toFixed(8) || '0.00000000'} suffix="LTC" />
        <StatCard label="LTC Value" value={`$${wallet?.ltcValueUsd?.toFixed(2) || '0.00'}`} suffix="USD" />
        <StatCard label="LTC Price" value={`$${wallet?.ltcPriceUsd?.toFixed(2) || '0.00'}`} suffix="per LTC" />
      </div>

      {wallet?.ltcAddress && (
        <div className="card" style={{ marginTop: 24 }}>
          <h3 style={styles.sectionTitle}>LTC Deposit Address</h3>
          <div style={styles.addressBox}>
            <code className="mono" style={styles.address}>{wallet.ltcAddress}</code>
            <button
              className="btn btn-secondary"
              onClick={() => navigator.clipboard.writeText(wallet.ltcAddress)}
              style={{ fontSize: 13 }}
            >
              Copy
            </button>
          </div>
          <p className="text-muted" style={{ marginTop: 8, fontSize: 13 }}>
            Send LTC to this address to convert to credits at current market rate
          </p>
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <h3 style={styles.sectionTitle}>Recent Transactions</h3>
        {transactions.length === 0 ? (
          <p className="text-muted" style={{ padding: '20px 0' }}>No transactions yet</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Amount</th>
                <th>Direction</th>
                <th>Note</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx._id}>
                  <td>
                    <span className={`badge ${getBadgeClass(tx.type)}`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="mono">{tx.amount.toFixed(2)}</td>
                  <td>
                    {tx.toUserId === user?.discordId ? (
                      <span className="text-green">IN</span>
                    ) : (
                      <span className="text-red">OUT</span>
                    )}
                  </td>
                  <td className="text-secondary">{tx.note || '-'}</td>
                  <td className="text-muted">{new Date(tx.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, suffix }) {
  return (
    <div className="card">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {suffix && <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>{suffix}</div>}
    </div>
  );
}

function getBadgeClass(type) {
  switch (type) {
    case 'deposit': case 'admin_add': return 'badge-green';
    case 'fee': case 'admin_take': return 'badge-red';
    case 'transfer': return 'badge-yellow';
    default: return 'badge-red';
  }
}

const styles = {
  header: { marginBottom: 8 },
  title: { fontSize: 28, fontWeight: 800 },
  sectionTitle: { fontSize: 16, fontWeight: 700, marginBottom: 16 },
  addressBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 16px',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 8,
  },
  address: {
    flex: 1,
    fontSize: 14,
    wordBreak: 'break-all',
    color: 'var(--red-primary)',
  },
};
