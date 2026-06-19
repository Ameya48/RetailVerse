import React, { useEffect, useState } from 'react'
import { StatCard } from '../components/Card'
import { userAPI, productAPI, orderAPI, paymentAPI } from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981']

export default function Dashboard() {
  const [stats, setStats] = useState({
    users: 0, products: 0, orders: 0,
    payments: { total_payments: 0, successful: 0, failed: 0, total_revenue: 0, success_rate: 0 },
  })
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [u, p, o, pay] = await Promise.allSettled([
          userAPI.get('/users'),
          productAPI.get('/products'),
          orderAPI.get('/orders'),
          paymentAPI.get('/payments/stats/summary'),
        ])
        setStats({
          users:    u.status    === 'fulfilled' ? u.value.data.length : 0,
          products: p.status    === 'fulfilled' ? p.value.data.total  : 0,
          orders:   o.status    === 'fulfilled' ? o.value.data.total  : 0,
          payments: pay.status  === 'fulfilled' ? pay.value.data      : stats.payments,
        })

        const svcChecks = await Promise.allSettled([
          userAPI.get('/health'),
          productAPI.get('/health'),
          orderAPI.get('/health'),
          paymentAPI.get('/health'),
        ])
        setServices([
          { name: 'user-service',    port: 8001, ok: svcChecks[0].status === 'fulfilled' },
          { name: 'product-service', port: 8002, ok: svcChecks[1].status === 'fulfilled' },
          { name: 'order-service',   port: 8003, ok: svcChecks[2].status === 'fulfilled' },
          { name: 'payment-service', port: 8004, ok: svcChecks[3].status === 'fulfilled' },
        ])
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const pieData = [
    { name: 'Success', value: stats.payments.successful || 0 },
    { name: 'Failed',  value: stats.payments.failed     || 0 },
    { name: 'Refunded',value: (stats.payments.total_payments - stats.payments.successful - stats.payments.failed) || 0 },
  ].filter(d => d.value > 0)

  const barData = [
    { name: 'Users',    count: stats.users },
    { name: 'Products', count: stats.products },
    { name: 'Orders',   count: stats.orders },
    { name: 'Payments', count: stats.payments.total_payments },
  ]

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.5px' }}>
          🌐 RetailVerse Dashboard
        </h1>
        <p style={{ color: '#64748b', marginTop: 4, fontSize: 14 }}>
          Global Marketplace Ecosystem — Live Overview
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 32 }}>
        <StatCard label="Total Users"     value={loading ? '...' : stats.users}    icon="👤" color="#6366f1" sub="Registered accounts" />
        <StatCard label="Products"        value={loading ? '...' : stats.products} icon="📦" color="#a855f7" sub="In catalog" />
        <StatCard label="Orders"          value={loading ? '...' : stats.orders}   icon="🛒" color="#f59e0b" sub="All time" />
        <StatCard label="Revenue"         value={loading ? '...' : `$${stats.payments.total_revenue?.toLocaleString()}`} icon="💰" color="#10b981" sub={`${stats.payments.success_rate}% success rate`} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 32 }}>
        {/* Bar Chart */}
        <div style={{
          background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
          border: '1px solid #2d2d4e',
          borderRadius: 16,
          padding: 24,
        }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: '#94a3b8', marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1 }}>
            Platform Overview
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData}>
              <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis stroke="#475569" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: '#1e1e3a', border: '1px solid #4f46e5', borderRadius: 8, color: '#f1f5f9' }} />
              <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div style={{
          background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
          border: '1px solid #2d2d4e',
          borderRadius: 16,
          padding: 24,
        }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: '#94a3b8', marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1 }}>
            Payment Distribution
          </h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e1e3a', border: '1px solid #4f46e5', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}>
              No payment data yet
            </div>
          )}
        </div>
      </div>

      {/* Service Health */}
      <div style={{
        background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
        border: '1px solid #2d2d4e',
        borderRadius: 16,
        padding: 24,
      }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#94a3b8', marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1 }}>
          🩺 Microservice Health
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {services.map(s => (
            <div key={s.name} style={{
              background: s.ok ? 'rgba(6,78,59,0.3)' : 'rgba(127,29,29,0.3)',
              border: `1px solid ${s.ok ? '#065f46' : '#991b1b'}`,
              borderRadius: 12,
              padding: 16,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{s.ok ? '🟢' : '🔴'}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: s.ok ? '#34d399' : '#f87171' }}>{s.name}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>:{s.port}</div>
              <div style={{ fontSize: 11, color: s.ok ? '#34d399' : '#f87171', marginTop: 4, fontWeight: 600 }}>
                {s.ok ? 'HEALTHY' : 'DOWN'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
