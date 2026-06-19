import React from 'react'

export default function Card({ children, style = {} }) {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #1e1e3a 0%, #1a1a2e 100%)',
      border: '1px solid #2d2d4e',
      borderRadius: 16,
      padding: 24,
      ...style,
    }}>
      {children}
    </div>
  )
}

export function StatCard({ label, value, icon, color = '#6366f1', sub }) {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #1e1e3a 0%, #1a1a2e 100%)',
      border: `1px solid ${color}33`,
      borderRadius: 16,
      padding: 24,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>{label}</span>
        <span style={{
          fontSize: 24,
          background: `${color}22`,
          padding: '6px 10px',
          borderRadius: 10,
        }}>{icon}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 800, color: '#f1f5f9' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#64748b' }}>{sub}</div>}
    </div>
  )
}

export function Badge({ status }) {
  const colors = {
    healthy: { bg: '#064e3b', text: '#34d399', border: '#065f46' },
    success: { bg: '#064e3b', text: '#34d399', border: '#065f46' },
    delivered: { bg: '#064e3b', text: '#34d399', border: '#065f46' },
    pending: { bg: '#78350f', text: '#fbbf24', border: '#92400e' },
    processing: { bg: '#1e3a5f', text: '#60a5fa', border: '#1d4ed8' },
    confirmed: { bg: '#1e3a5f', text: '#60a5fa', border: '#1d4ed8' },
    shipped: { bg: '#312e81', text: '#a78bfa', border: '#4338ca' },
    failed: { bg: '#7f1d1d', text: '#f87171', border: '#991b1b' },
    cancelled: { bg: '#7f1d1d', text: '#f87171', border: '#991b1b' },
    refunded: { bg: '#4a1d96', text: '#c4b5fd', border: '#6d28d9' },
  }
  const c = colors[status] || { bg: '#1e293b', text: '#94a3b8', border: '#334155' }
  return (
    <span style={{
      background: c.bg,
      color: c.text,
      border: `1px solid ${c.border}`,
      borderRadius: 6,
      padding: '3px 10px',
      fontSize: 11,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    }}>
      {status}
    </span>
  )
}
