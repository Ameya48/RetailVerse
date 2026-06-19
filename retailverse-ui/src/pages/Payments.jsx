import React, { useEffect, useState } from 'react'
import { paymentAPI, orderAPI } from '../api'
import { Badge, StatCard } from '../components/Card'

export default function Payments() {
  const [payments, setPayments] = useState([])
  const [stats, setStats] = useState({})
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [msg, setMsg] = useState({ text: '', type: 'success' })
  const [form, setForm] = useState({ order_id: '', user_id: '', amount: '', payment_method: 'card' })

  const load = async () => {
    try {
      const [p, s, o] = await Promise.all([
        paymentAPI.get('/payments'),
        paymentAPI.get('/payments/stats/summary'),
        orderAPI.get('/orders'),
      ])
      setPayments(p.data.payments || [])
      setStats(s.data)
      setOrders(o.data.orders || [])
    } catch { }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    try {
      const res = await paymentAPI.post('/payments', {
        ...form,
        amount: parseFloat(form.amount),
        payment_details: { method: form.payment_method },
      })
      if (res.data.status === 'success') {
        setMsg({ text: `✅ Payment successful! TXN: ${res.data.transaction_id}`, type: 'success' })
      } else {
        setMsg({ text: `⚠️ Payment failed: ${res.data.message} (retry allowed)`, type: 'warn' })
      }
      setShowForm(false)
      setForm({ order_id: '', user_id: '', amount: '', payment_method: 'card' })
      load()
    } catch (err) {
      setMsg({ text: '❌ ' + (err.response?.data?.detail || 'Error'), type: 'error' })
    }
    setTimeout(() => setMsg({ text: '', type: 'success' }), 5000)
  }

  const refund = async (paymentId) => {
    if (!window.confirm('Process full refund for this payment?')) return
    try {
      await paymentAPI.post(`/payments/${paymentId}/refund`, {
        payment_id: paymentId,
        reason: 'Customer requested refund',
      })
      setMsg({ text: '✅ Refund processed successfully', type: 'success' })
      load()
    } catch (err) {
      setMsg({ text: '❌ ' + (err.response?.data?.detail || 'Refund failed'), type: 'error' })
    }
    setTimeout(() => setMsg({ text: '', type: 'success' }), 4000)
  }

  const msgColors = {
    success: { bg: '#1e3a2e', border: '#065f46', text: '#34d399' },
    warn:    { bg: '#3a2e1e', border: '#92400e', text: '#fbbf24' },
    error:   { bg: '#3a1e1e', border: '#991b1b', text: '#f87171' },
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>💳 Payments</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Payment gateway simulation</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={btnStyle('#10b981')}>
          {showForm ? '✕ Cancel' : '+ Process Payment'}
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        <StatCard label="Total"     value={stats.total_payments || 0}             icon="💳" color="#6366f1" />
        <StatCard label="Successful" value={stats.successful || 0}                icon="✅" color="#10b981" />
        <StatCard label="Failed"    value={stats.failed || 0}                     icon="❌" color="#ef4444" />
        <StatCard label="Revenue"   value={`$${(stats.total_revenue || 0).toLocaleString()}`} icon="💰" color="#f59e0b" sub={`${stats.success_rate || 0}% success rate`} />
      </div>

      {msg.text && (
        <div style={{
          background: msgColors[msg.type].bg,
          border: `1px solid ${msgColors[msg.type].border}`,
          borderRadius: 10, padding: '12px 16px', marginBottom: 20,
          color: msgColors[msg.type].text, fontSize: 14,
        }}>{msg.text}</div>
      )}

      {showForm && (
        <form onSubmit={submit} style={{ background: '#1e1e3a', border: '1px solid #10b98155', borderRadius: 16, padding: 24, marginBottom: 28 }}>
          <h3 style={{ color: '#34d399', marginBottom: 16, fontSize: 15, fontWeight: 700 }}>Process Payment</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Order</label>
              <select value={form.order_id} onChange={e => {
                const o = orders.find(o => o.id === e.target.value)
                setForm({ ...form, order_id: e.target.value, user_id: o?.user_id || '', amount: o?.total_amount || '' })
              }} required style={inputStyle}>
                <option value="">-- Select Order --</option>
                {orders.filter(o => o.payment_status !== 'paid').map(o => (
                  <option key={o.id} value={o.id}>#{o.id} — ${o.total_amount} ({o.status})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>User ID</label>
              <input value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })}
                required placeholder="User ID" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Amount ($)</label>
              <input type="number" step="0.01" value={form.amount}
                onChange={e => setForm({ ...form, amount: e.target.value })} required style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Payment Method</label>
              <select value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })} style={inputStyle}>
                <option value="card">💳 Credit/Debit Card</option>
                <option value="upi">📱 UPI</option>
                <option value="netbanking">🏦 Net Banking</option>
                <option value="wallet">👛 Wallet</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: 12, padding: '10px 14px', background: '#0f0f1a', borderRadius: 8, fontSize: 12, color: '#64748b' }}>
            ⚠️ Note: 10% chance of gateway failure (realistic simulation)
          </div>
          <button type="submit" style={{ ...btnStyle('#10b981'), marginTop: 16 }}>Process Payment</button>
        </form>
      )}

      <div style={{ background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#16213e', borderBottom: '1px solid #2d2d4e' }}>
              {['Payment ID', 'Order', 'Amount', 'Method', 'Status', 'TXN ID', 'Action'].map(h => (
                <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#475569' }}>Loading...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#475569' }}>No payments yet. Process one above.</td></tr>
            ) : payments.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid #1a1a2e' }}
                onMouseEnter={e => e.currentTarget.style.background = '#16213e'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontSize: 12, color: '#a5b4fc' }}>{p.id}</td>
                <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontSize: 12, color: '#94a3b8' }}>{p.order_id}</td>
                <td style={{ padding: '14px 20px', color: '#34d399', fontWeight: 700 }}>${p.amount?.toFixed(2)}</td>
                <td style={{ padding: '14px 20px', color: '#94a3b8', fontSize: 13, textTransform: 'capitalize' }}>{p.payment_method}</td>
                <td style={{ padding: '14px 20px' }}><Badge status={p.status} /></td>
                <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontSize: 11, color: '#475569' }}>
                  {p.transaction_id || p.error_code || '—'}
                </td>
                <td style={{ padding: '14px 20px' }}>
                  {p.status === 'success' && (
                    <button onClick={() => refund(p.id)} style={{
                      background: 'transparent', border: '1px solid #7c3aed', color: '#a78bfa',
                      borderRadius: 6, padding: '4px 12px', fontSize: 12, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                    }}>Refund</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const btnStyle = (color) => ({
  background: `linear-gradient(135deg, ${color}, ${color}cc)`,
  color: '#000',
  border: 'none',
  borderRadius: 10,
  padding: '10px 20px',
  fontSize: 14,
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: 'Inter, sans-serif',
})

const inputStyle = {
  background: '#0f0f1a',
  border: '1px solid #2d2d4e',
  borderRadius: 8,
  padding: '10px 14px',
  color: '#e2e8f0',
  fontSize: 14,
  width: '100%',
  fontFamily: 'Inter, sans-serif',
  outline: 'none',
}

const labelStyle = {
  display: 'block',
  fontSize: 12,
  color: '#64748b',
  fontWeight: 600,
  marginBottom: 6,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
}
