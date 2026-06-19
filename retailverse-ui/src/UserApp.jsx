import React, { useState } from 'react'
import UserShop from './pages/user/UserShop'
import UserOrders from './pages/user/UserOrders'
import UserCheckout from './pages/user/UserCheckout'

export default function UserApp({ session, onLogout }) {
  const [page, setPage] = useState('shop')
  const [cart, setCart] = useState([])
  const [checkoutOrder, setCheckoutOrder] = useState(null)

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id)
      if (existing) {
        return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i)
      }
      return [...prev, { ...product, qty: 1 }]
    })
  }

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(i => i.id !== productId))
  }

  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0)

  const navItems = [
    { id: 'shop',    label: 'Shop',       icon: '🛍️' },
    { id: 'orders',  label: 'My Orders',  icon: '📋' },
    { id: 'checkout',label: 'Checkout',   icon: '🛒', badge: cart.length },
  ]

  const renderPage = () => {
    switch (page) {
      case 'shop':     return <UserShop session={session} onAddToCart={addToCart} />
      case 'orders':   return <UserOrders session={session} />
      case 'checkout': return (
        <UserCheckout
          session={session}
          cart={cart}
          cartTotal={cartTotal}
          onRemove={removeFromCart}
          onOrderPlaced={(orderId) => {
            setCart([])
            setCheckoutOrder(orderId)
            setPage('orders')
          }}
        />
      )
      default: return <UserShop session={session} onAddToCart={addToCart} />
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f0f1a' }}>
      {/* User Sidebar */}
      <aside style={{
        width: 240,
        background: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 100%)',
        borderRight: '1px solid #2d2d4e',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
        position: 'sticky',
        top: 0,
        height: '100vh',
      }}>
        {/* Logo */}
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{
            fontSize: 22, fontWeight: 800,
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>🛍️ RetailVerse</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>MARKETPLACE</div>
        </div>

        {/* User info */}
        <div style={{
          margin: '0 16px 24px',
          padding: '12px 16px',
          background: 'linear-gradient(135deg, #312e81, #1e1b4b)',
          borderRadius: 12,
          border: '1px solid #4338ca',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 8,
          }}>
            {session.name?.charAt(0).toUpperCase()}
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>{session.name}</div>
          <div style={{ fontSize: 11, color: '#818cf8', marginTop: 2 }}>{session.email}</div>
          <div style={{
            marginTop: 6, fontSize: 10, fontWeight: 700,
            background: '#4f46e5', color: '#c7d2fe',
            borderRadius: 4, padding: '2px 8px', display: 'inline-block',
          }}>SHOPPER</div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1 }}>
          {navItems.map(item => (
            <button key={item.id} onClick={() => setPage(item.id)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12, padding: '12px 24px',
                background: page === item.id
                  ? 'linear-gradient(90deg, rgba(99,102,241,0.2), transparent)'
                  : 'transparent',
                border: 'none',
                borderLeft: page === item.id ? '3px solid #6366f1' : '3px solid transparent',
                color: page === item.id ? '#a5b4fc' : '#94a3b8',
                fontSize: 14, fontWeight: page === item.id ? 600 : 400,
                cursor: 'pointer', transition: 'all 0.2s',
                textAlign: 'left', fontFamily: 'Inter, sans-serif',
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                {item.label}
              </div>
              {item.badge > 0 && (
                <span style={{
                  background: '#6366f1', color: '#fff',
                  borderRadius: '50%', width: 20, height: 20,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700,
                }}>{item.badge}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Cart total */}
        {cart.length > 0 && (
          <div style={{
            margin: '0 16px 16px',
            padding: '12px 16px',
            background: 'rgba(16,185,129,0.1)',
            border: '1px solid #065f46',
            borderRadius: 10,
          }}>
            <div style={{ fontSize: 11, color: '#34d399', fontWeight: 700, marginBottom: 4 }}>
              🛒 CART TOTAL
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#34d399' }}>
              ${cartTotal.toFixed(2)}
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>{cart.length} item(s)</div>
            <button onClick={() => setPage('checkout')} style={{
              marginTop: 8, width: '100%',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: '#fff', border: 'none', borderRadius: 8,
              padding: '8px', fontSize: 12, fontWeight: 700,
              cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}>Checkout →</button>
          </div>
        )}

        {/* Logout */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #2d2d4e' }}>
          <button onClick={onLogout} style={{
            width: '100%', background: 'transparent',
            border: '1px solid #2d2d4e', borderRadius: 8,
            color: '#64748b', padding: '8px', fontSize: 13,
            cursor: 'pointer', fontFamily: 'Inter, sans-serif',
          }}>← Logout</button>
        </div>
      </aside>

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        {renderPage()}
      </main>
    </div>
  )
}
