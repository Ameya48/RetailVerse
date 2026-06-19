import React from 'react'

const nav = [
  { id: 'dashboard', label: 'Dashboard',  icon: '📊' },
  { id: 'products',  label: 'Products',   icon: '📦' },
  { id: 'orders',    label: 'Orders',     icon: '🛒' },
  { id: 'payments',  label: 'Payments',   icon: '💳' },
  { id: 'users',     label: 'Users',      icon: '👤' },
]

export default function Sidebar({ active, onNavigate, session, onLogout }) {
  return (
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
      <div style={{ padding: '0 24px 32px' }}>
        <div style={{
          fontSize: 22,
          fontWeight: 800,
          background: 'linear-gradient(135deg, #6366f1, #a855f7)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.5px',
        }}>
          🛍️ RetailVerse
        </div>
        <div style={{ fontSize: 11, color: '#64748b', marginTop: 4, fontWeight: 500 }}>
          GLOBAL MARKETPLACE
        </div>
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1 }}>
        {nav.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 24px',
              background: active === item.id
                ? 'linear-gradient(90deg, rgba(99,102,241,0.2), transparent)'
                : 'transparent',
              border: 'none',
              borderLeft: active === item.id ? '3px solid #6366f1' : '3px solid transparent',
              color: active === item.id ? '#a5b4fc' : '#94a3b8',
              fontSize: 14,
              fontWeight: active === item.id ? 600 : 400,
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'left',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            <span style={{ fontSize: 18 }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ padding: '16px 24px', borderTop: '1px solid #2d2d4e' }}>
        {session && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
              Logged in as
            </div>
            <div style={{ fontSize: 12, color: '#a5b4fc', fontWeight: 600 }}>{session.name}</div>
            <div style={{
              marginTop: 4, fontSize: 10, fontWeight: 700,
              background: '#f59e0b22', color: '#f59e0b',
              border: '1px solid #92400e', borderRadius: 4,
              padding: '2px 8px', display: 'inline-block',
            }}>ADMIN</div>
          </div>
        )}

        {onLogout && (
          <button onClick={onLogout} style={{
            width: '100%', background: 'transparent',
            border: '1px solid #2d2d4e', borderRadius: 8,
            color: '#64748b', padding: '8px', fontSize: 13,
            cursor: 'pointer', fontFamily: 'Inter, sans-serif',
          }}>← Logout</button>
        )}
      </div>
    </aside>
  )
}
