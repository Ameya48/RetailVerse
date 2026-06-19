import React, { useEffect, useState } from 'react'
import { productAPI } from '../../api'

export default function UserShop({ session, onAddToCart }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [categories, setCategories] = useState(['All'])
  const [added, setAdded] = useState({})

  useEffect(() => {
    async function load() {
      try {
        const [p, c] = await Promise.all([
          productAPI.get('/products'),
          productAPI.get('/categories'),
        ])
        setProducts(p.data.products || [])
        setCategories(['All', ...(c.data.categories || [])])
      } catch { }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const handleAdd = (product) => {
    onAddToCart(product)
    setAdded(prev => ({ ...prev, [product.id]: true }))
    setTimeout(() => setAdded(prev => ({ ...prev, [product.id]: false })), 1500)
  }

  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'All' || p.category === category
    return matchSearch && matchCat
  })

  const categoryColors = {
    Electronics: '#6366f1', Sports: '#10b981', Food: '#f59e0b',
    Books: '#3b82f6', Clothing: '#ec4899', default: '#8b5cf6',
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>
          🛍️ Shop
        </h1>
        <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
          Welcome back, <span style={{ color: '#a5b4fc', fontWeight: 600 }}>{session.name}</span>! {products.length} products available.
        </p>
      </div>

      {/* Search + Filter */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Search products..."
          style={{
            flex: 1, minWidth: 200,
            background: '#1e1e3a', border: '1px solid #2d2d4e',
            borderRadius: 10, padding: '10px 16px',
            color: '#e2e8f0', fontSize: 14, outline: 'none',
            fontFamily: 'Inter, sans-serif',
          }}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button key={cat} onClick={() => setCategory(cat)} style={{
              padding: '8px 16px',
              background: category === cat
                ? 'linear-gradient(135deg, #6366f1, #4f46e5)'
                : '#1e1e3a',
              border: `1px solid ${category === cat ? '#6366f1' : '#2d2d4e'}`,
              borderRadius: 8, color: category === cat ? '#fff' : '#94a3b8',
              fontSize: 13, fontWeight: category === cat ? 700 : 400,
              cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}>{cat}</button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>
          Loading products...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>
          No products found
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 20,
        }}>
          {filtered.map(p => {
            const catColor = categoryColors[p.category] || categoryColors.default
            const inStock = (p.stock || p.current_stock || 0) > 0
            return (
              <div key={p.id} style={{
                background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
                border: '1px solid #2d2d4e',
                borderRadius: 16,
                overflow: 'hidden',
                transition: 'transform 0.2s, border-color 0.2s',
                cursor: 'pointer',
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.borderColor = catColor
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.borderColor = '#2d2d4e'
                }}
              >
                {/* Product image placeholder */}
                <div style={{
                  height: 140,
                  background: `linear-gradient(135deg, ${catColor}22, ${catColor}11)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 56,
                  borderBottom: `1px solid ${catColor}33`,
                }}>
                  {p.category === 'Electronics' ? '💻' :
                   p.category === 'Sports' ? '👟' :
                   p.category === 'Food' ? '☕' :
                   p.category === 'Books' ? '📚' :
                   p.category === 'Clothing' ? '👕' : '📦'}
                </div>

                <div style={{ padding: 16 }}>
                  {/* Category badge */}
                  <span style={{
                    background: `${catColor}22`, color: catColor,
                    border: `1px solid ${catColor}44`,
                    borderRadius: 6, padding: '2px 8px',
                    fontSize: 11, fontWeight: 700,
                  }}>{p.category}</span>

                  <div style={{ marginTop: 10, fontSize: 15, fontWeight: 700, color: '#e2e8f0', lineHeight: 1.3 }}>
                    {p.name}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
                    {p.description}
                  </div>

                  <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#34d399' }}>
                      ${p.price?.toFixed(2)}
                    </div>
                    <div style={{ fontSize: 11, color: inStock ? '#34d399' : '#f87171', fontWeight: 600 }}>
                      {inStock ? `${p.stock || p.current_stock} in stock` : 'Out of stock'}
                    </div>
                  </div>

                  <button
                    onClick={() => inStock && handleAdd(p)}
                    disabled={!inStock}
                    style={{
                      marginTop: 12, width: '100%',
                      padding: '10px',
                      background: added[p.id]
                        ? 'linear-gradient(135deg, #10b981, #059669)'
                        : inStock
                          ? `linear-gradient(135deg, ${catColor}, ${catColor}cc)`
                          : '#1e293b',
                      border: 'none', borderRadius: 10,
                      color: inStock ? '#fff' : '#475569',
                      fontSize: 13, fontWeight: 700,
                      cursor: inStock ? 'pointer' : 'not-allowed',
                      fontFamily: 'Inter, sans-serif',
                      transition: 'all 0.2s',
                    }}>
                    {added[p.id] ? '✅ Added to Cart' : inStock ? '+ Add to Cart' : 'Out of Stock'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
