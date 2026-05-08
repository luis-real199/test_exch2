import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { api } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creditForm, setCreditForm] = useState({ discordId: '', amount: '', note: '', action: 'add' });
  const [formMessage, setFormMessage] = useState('');

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    try {
      const [statsRes, usersRes, ticketsRes] = await Promise.all([
        api.get('/api/admin/stats'),
        api.get('/api/admin/users'),
        api.get('/api/admin/tickets'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setTickets(ticketsRes.data);
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreditAction(e) {
    e.preventDefault();
    setFormMessage('');
    const { discordId, amount, note, action } = creditForm;
    if (!discordId || !amount) return setFormMessage('Discord ID and amount are required');

    try {
      await api.post(`/api/admin/credits/${action}`, {
        discordId,
        amount: parseFloat(amount),
        note,
      });
      setFormMessage(`Credits ${action === 'add' ? 'added' : 'removed'} successfully`);
      setCreditForm({ discordId: '', amount: '', note: '', action: 'add' });
      fetchAll();
    } catch (err) {
      setFormMessage(`Error: ${err.response?.data?.error || err.message}`);
    }
  }

  if (loading) return <div className="page container loading">Loading admin panel...</div>;

  return (
    <div className="page container fade-in">
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 24 }}>Admin Panel</h1>

      {stats && (
        <div className="grid grid-4">
          <div className="card card-glow">
            <div className="stat-value">{stats.totalFeesCollected.toFixed(2)}</div>
            <div className="stat-label">Total Fees Collected</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.totalExchanges}</div>
            <div className="stat-label">Total Exchanges</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.creditsInCirculation.toFixed(2)}</div>
            <div className="stat-label">Credits in Circulation</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.fees24h.toFixed(2)}</div>
            <div className="stat-label">Fees (24h)</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-label">Total Users</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.totalExchangers}</div>
            <div className="stat-label">Active Exchangers</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.openTickets}</div>
            <div className="stat-label">Open Tickets</div>
          </div>
          <div className="card">
            <div className="stat-value">{stats.feeRate}%</div>
            <div className="stat-label">Fee Rate</div>
          </div>
        </div>
      )}

      <div className="grid grid-2" style={{ marginTop: 24 }}>
        <div className="card">
          <h3 style={styles.sectionTitle}>Manage Credits</h3>
          <form onSubmit={handleCreditAction} style={styles.form}>
            {formMessage && (
              <div style={{
                padding: '8px 12px',
                borderRadius: 8,
                fontSize: 13,
                background: formMessage.startsWith('Error') ? 'var(--red-dim)' : 'var(--green-dim)',
                color: formMessage.startsWith('Error') ? 'var(--red-primary)' : 'var(--green)',
              }}>
                {formMessage}
              </div>
            )}
            <div style={styles.row}>
              <button
                type="button"
                className={`btn ${creditForm.action === 'add' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCreditForm(f => ({ ...f, action: 'add' }))}
                style={{ flex: 1 }}
              >
                Add Credits
              </button>
              <button
                type="button"
                className={`btn ${creditForm.action === 'take' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCreditForm(f => ({ ...f, action: 'take' }))}
                style={{ flex: 1 }}
              >
                Take Credits
              </button>
            </div>
            <input
              className="input"
              placeholder="Discord ID"
              value={creditForm.discordId}
              onChange={e => setCreditForm(f => ({ ...f, discordId: e.target.value }))}
            />
            <input
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Amount"
              value={creditForm.amount}
              onChange={e => setCreditForm(f => ({ ...f, amount: e.target.value }))}
            />
            <input
              className="input"
              placeholder="Note (optional)"
              value={creditForm.note}
              onChange={e => setCreditForm(f => ({ ...f, note: e.target.value }))}
            />
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              {creditForm.action === 'add' ? 'Add Credits' : 'Take Credits'}
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={styles.sectionTitle}>Recent Tickets</h3>
          {tickets.length === 0 ? (
            <p className="text-muted">No tickets</p>
          ) : (
            <div style={{ maxHeight: 400, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.slice(0, 15).map(t => (
                    <tr key={t._id}>
                      <td className="mono" style={{ fontSize: 12 }}>{t.ticketId}</td>
                      <td>{t.type.replace(/_/g, ' ')}</td>
                      <td>
                        <span className={`badge ${getTicketBadge(t.status)}`}>{t.status}</span>
                      </td>
                      <td className="text-muted">{new Date(t.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h3 style={styles.sectionTitle}>All Users</h3>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Discord ID</th>
                <th>Credits</th>
                <th>Exchanges</th>
                <th>Fees Paid</th>
                <th>Role</th>
                <th>Verified</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td style={{ fontWeight: 600 }}>{u.username}</td>
                  <td className="mono text-muted" style={{ fontSize: 12 }}>{u.discordId}</td>
                  <td className="mono">{u.credits.toFixed(2)}</td>
                  <td>{u.totalExchanges}</td>
                  <td className="mono text-red">{u.totalFeesPaid.toFixed(2)}</td>
                  <td>
                    {u.isExchanger && <span className="badge badge-yellow">Exchanger</span>}
                    {u.isAdmin && <span className="badge badge-red" style={{ marginLeft: 4 }}>Admin</span>}
                  </td>
                  <td>{u.verified ? <span className="text-green">Yes</span> : <span className="text-muted">No</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function getTicketBadge(status) {
  switch (status) {
    case 'open': return 'badge-green';
    case 'closed': case 'cancelled': return 'badge-red';
    default: return 'badge-yellow';
  }
}

const styles = {
  sectionTitle: { fontSize: 16, fontWeight: 700, marginBottom: 16 },
  form: { display: 'flex', flexDirection: 'column', gap: 12 },
  row: { display: 'flex', gap: 8 },
};
