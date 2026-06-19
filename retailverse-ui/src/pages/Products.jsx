import React, { useEffect, useState } from 'react'
import { productAPI } from '../api'
import { Badge } from '../components/Card'

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '', stock: '', seller_id: '' })
  const [showForm, setShowForm] = useState(false)
  const [msg, setMsg] = useState('')
  const [filter, setFilter] = useState('')

  const load = async () => {
    try {
      const res = await productAPI.get('/products')
      setProducts(res.data.products || [])
    } catch { setProducts([]) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    try {
      await productAPI.post('/products', {
        ...form,
        price: parseFloat(form.price),
        stock: parseInt(form.stock),
      })
      setMsg('✅ Product added successfully!')
      setForm({ name: '', description: '', price: '', category: '', stock: '', seller_id: '' })
      setShowForm(false)
      load()
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.detail || 'Failed'))
    }
    setTimeout(() => setMsg(''), 3000)
  }

  const filtered = filter
    ? products.filter(p => p.category?.toLowerCase().includes(filter.toLowerCase()) || p.name?.toLowerCase().includes(filter.toLowerCase()))
    : products

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>📦 Products</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{products.length} items in catalog</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={btnStyle('#6366f1')}>
          {showForm ? '✕ Cancel' : '+ Add Product'}
        </button>
      </div>

      {msg && <div style={{ background: '#1e3a2e', border: '1px solid #065f46', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#34d399', fontSize: 14 }}>{msg}</div>}

      {showForm && (
        <form onSubmit={submit} style={{ background: '#1e1e3a', border: '1px solid #4f46e5', borderRadius: 16, padding: 24, marginBottom: 28 }}>
          <h3 style={{ color: '#a5b4fc', marginBottom: 16, fontSize: 15, fontWeight: 700 }}>New Product</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              ['name', 'Product Name'], ['description', 'Description'],
              ['price', 'Price ($)'],   ['category', 'Category'],
              ['stock', 'Stock Qty'],   ['seller_id', 'Seller ID'],
            ].map(([k, label]) => (
              <div key={k}>
                <label style={labelStyle}>{label}</label>
                <input value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}
                  required style={inputStyle} placeholder={label} />
              </div>
            ))}
          </div>
          <button type="submit" style={{ ...btnStyle('#10b981'), marginTop: 16 }}>Add Product</button>
        </form>
      )}

      {/* Filter */}
      <div style={{ marginBottom: 20 }}>
        <input value={filter} onChange={e => setFilter(e.target.value)}
          placeholder="🔍 Filter by name or category..."
          style={{ ...inputStyle, width: 320 }} />
      </div>

      {/* Table */}
      <div style={{ background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#16213e', borderBottom: '1px solid #2d2d4e' }}>
              {['Product', 'Category', 'Price', 'Stock', 'Seller'].map(h => (
                <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#475569' }}>Loading products...</td></tr>
            ) : filtered.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid #1a1a2e', transition: 'background 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#16213e'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: '14px 20px' }}>
                  <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: 14 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{p.description?.slice(0, 40)}...</div>
                </td>
                <td style={{ padding: '14px 20px' }}>
                  <span style={{ background: '#312e81', color: '#a78bfa', borderRadius: 6, padding: '3px 10px', fontSize: 12, fontWeight: 600 }}>{p.category}</span>
                </td>
                <td style={{ padding: '14px 20px', color: '#34d399', fontWeight: 700, fontSize: 15 }}>${p.price?.toFixed(2)}</td>
                <td style={{ padding: '14px 20px' }}>
                  <span style={{ color: (p.stock || p.current_stock) > 10 ? '#34d399' : '#f87171', fontWeight: 600 }}>
                    {p.stock || p.current_stock || 0} units
                  </span>
                </td>
                <td style={{ padding: '14px 20px', color: '#64748b', fontSize: 13 }}>{p.seller_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: '#475569' }}>No products found</div>
        )}
      </div>
    </div>
  )
}

const btnStyle = (color) => ({
  background: `linear-gradient(135deg, ${color}, ${color}cc)`,
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '10px 20px',
  fontSize: 14,
  fontWeight: 600,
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
