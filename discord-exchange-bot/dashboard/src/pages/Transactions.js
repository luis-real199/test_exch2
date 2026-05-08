import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Transactions() {
  const { user, api } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    async function fetchTransactions() {
      try {
        const endpoint = user?.isAdmin ? '/api/admin/transactions?limit=100' : '/api/user/transactions?limit=100';
        const { data } = await api.get(endpoint);
        setTransactions(data);
      } catch (err) {
        console.error('Failed to fetch transactions:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchTransactions();
  }, [api, user]);

  const filtered = filter === 'all'
    ? transactions
    : transactions.filter(tx => tx.type === filter);

  if (loading) return <div className="page container loading">Loading transactions...</div>;

  return (
    <div className="page container fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>Transaction History</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'deposit', 'transfer', 'fee', 'admin_add', 'admin_take'].map(f => (
            <button
              key={f}
              className={`btn ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter(f)}
              style={{ fontSize: 12, padding: '6px 12px' }}
            >
              {f === 'all' ? 'All' : f.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <p className="text-muted" style={{ padding: '40px 0', textAlign: 'center' }}>
            No transactions found
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Amount</th>
                  <th>Fee</th>
                  <th>Note</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(tx => (
                  <tr key={tx._id}>
                    <td>
                      <span className={`badge ${getBadgeClass(tx.type)}`}>
                        {tx.type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="mono text-muted" style={{ fontSize: 12 }}>
                      {tx.fromUserId ? tx.fromUserId.slice(0, 8) + '...' : '-'}
                    </td>
                    <td className="mono text-muted" style={{ fontSize: 12 }}>
                      {tx.toUserId === 'ADMIN_WALLET' ? (
                        <span className="text-red">Admin Wallet</span>
                      ) : tx.toUserId ? (
                        tx.toUserId.slice(0, 8) + '...'
                      ) : '-'}
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>{tx.amount.toFixed(2)}</td>
                    <td className="mono text-red">{tx.fee > 0 ? tx.fee.toFixed(2) : '-'}</td>
                    <td className="text-secondary" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tx.note || '-'}
                    </td>
                    <td>
                      <span className={`badge ${tx.status === 'completed' ? 'badge-green' : 'badge-yellow'}`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ marginTop: 16, textAlign: 'right' }}>
        <span className="text-muted" style={{ fontSize: 13 }}>
          Showing {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>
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
