import React, { useEffect, useState } from 'react'
import { orderAPI, productAPI } from '../api'
import { Badge } from '../components/Card'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ user_id: '', product_id: '', quantity: 1, shipping_address: '' })
  const [expandedId, setExpandedId] = useState(null)

  const load = async () => {
    try {
      const [o, p] = await Promise.all([
        orderAPI.get('/orders'),
        productAPI.get('/products'),
      ])
      setOrders(o.data.orders || [])
      setProducts(p.data.products || [])
    } catch { }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    try {
      const res = await orderAPI.post('/orders', {
        user_id: form.user_id,
        items: [{ product_id: form.product_id, quantity: parseInt(form.quantity) }],
        shipping_address: form.shipping_address,
      })
      setMsg(`✅ Order created! ID: ${res.data.order_id} | Total: $${res.data.total_amount}`)
      setForm({ user_id: '', product_id: '', quantity: 1, shipping_address: '' })
      setShowForm(false)
      load()
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.detail || 'Failed to create order'))
    }
    setTimeout(() => setMsg(''), 5000)
  }

  const updateStatus = async (id, status) => {
    try {
      await orderAPI.put(`/orders/${id}/status`, { status })
      load()
    } catch (err) {
      alert('Failed: ' + (err.response?.data?.detail || err.message))
    }
  }

  const statusFlow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>🛒 Orders</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{orders.length} total orders</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={btnStyle('#f59e0b')}>
          {showForm ? '✕ Cancel' : '+ Create Order'}
        </button>
      </div>

      {msg && <div style={{ background: '#1e3a2e', border: '1px solid #065f46', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#34d399', fontSize: 14 }}>{msg}</div>}

      {showForm && (
        <form onSubmit={submit} style={{ background: '#1e1e3a', border: '1px solid #f59e0b55', borderRadius: 16, padding: 24, marginBottom: 28 }}>
          <h3 style={{ color: '#fbbf24', marginBottom: 16, fontSize: 15, fontWeight: 700 }}>New Order</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>User ID</label>
              <input value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })}
                required placeholder="e.g. abc123" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Product</label>
              <select value={form.product_id} onChange={e => setForm({ ...form, product_id: e.target.value })}
                required style={inputStyle}>
                <option value="">-- Select Product --</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Quantity</label>
              <input type="number" min="1" value={form.quantity}
                onChange={e => setForm({ ...form, quantity: e.target.value })} required style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Shipping Address</label>
              <input value={form.shipping_address} onChange={e => setForm({ ...form, shipping_address: e.target.value })}
                required placeholder="123 Main St, City" style={inputStyle} />
            </div>
          </div>
          <button type="submit" style={{ ...btnStyle('#10b981'), marginTop: 16 }}>Place Order</button>
        </form>
      )}

      <div style={{ background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#16213e', borderBottom: '1px solid #2d2d4e' }}>
              {['Order ID', 'User', 'Total', 'Status', 'Date', 'Actions'].map(h => (
                <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#475569' }}>Loading orders...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#475569' }}>No orders yet. Create one above.</td></tr>
            ) : orders.map(o => (
              <React.Fragment key={o.id}>
                <tr style={{ borderBottom: '1px solid #1a1a2e', cursor: 'pointer' }}
                  onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
                  onMouseEnter={e => e.currentTarget.style.background = '#16213e'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontSize: 13, color: '#a5b4fc' }}>{o.id}</td>
                  <td style={{ padding: '14px 20px', color: '#94a3b8', fontSize: 13 }}>{o.user_id}</td>
                  <td style={{ padding: '14px 20px', color: '#34d399', fontWeight: 700 }}>${o.total_amount}</td>
                  <td style={{ padding: '14px 20px' }}><Badge status={o.status} /></td>
                  <td style={{ padding: '14px 20px', color: '#64748b', fontSize: 12 }}>
                    {new Date(o.created_at * 1000).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <select
                      value={o.status}
                      onChange={e => { e.stopPropagation(); updateStatus(o.id, e.target.value) }}
                      onClick={e => e.stopPropagation()}
                      style={{ ...inputStyle, width: 'auto', padding: '6px 10px', fontSize: 12 }}>
                      {statusFlow.map(s => <option key={s} value={s}>{s}</option>)}
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                </tr>
                {expandedId === o.id && (
                  <tr style={{ background: '#13132a' }}>
                    <td colSpan={6} style={{ padding: '16px 24px' }}>
                      <div style={{ fontSize: 13, color: '#94a3b8' }}>
                        <strong style={{ color: '#a5b4fc' }}>Items:</strong>
                        {o.items?.map((item, i) => (
                          <span key={i} style={{ marginLeft: 12, background: '#1e1e3a', borderRadius: 6, padding: '3px 10px' }}>
                            {item.product_name} × {item.quantity} @ ${item.unit_price}
                          </span>
                        ))}
                        <span style={{ marginLeft: 20 }}><strong style={{ color: '#a5b4fc' }}>Ship to:</strong> {o.shipping_address}</span>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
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
