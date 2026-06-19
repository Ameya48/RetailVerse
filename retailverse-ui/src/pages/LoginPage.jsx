import React, { useState } from 'react'
import { userAPI } from '../api'

// Admin credentials (hardcoded for demo)
const ADMIN_EMAIL = 'admin@retailverse.com'
const ADMIN_PASSWORD = 'admin123'

export default function LoginPage({ onLogin }) {
  const [tab, setTab] = useState('login')       // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const login = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // Admin shortcut
    if (form.email === ADMIN_EMAIL && form.password === ADMIN_PASSWORD) {
      onLogin({
        token: 'admin-token',
        userId: 'admin-001',
        name: 'Admin',
        email: ADMIN_EMAIL,
        role: 'admin',
      })
      return
    }

    try {
      const res = await userAPI.post('/users/login', {
        email: form.email,
        password: form.password,
      })
      // Get user details
      const userRes = await userAPI.get(`/users/${res.data.user_id}`)
      onLogin({
        token: res.data.access_token,
        userId: res.data.user_id,
        name: userRes.data.name,
        email: userRes.data.email,
        role: 'user',
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  const register = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await userAPI.post('/users/register', {
        name: form.name,
        email: form.email,
        password: form.password,
      })
      setSuccess('Account created! You can now login.')
      setTab('login')
      setForm({ ...form, name: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #1e1b4b 0%, #0f0f1a 50%, #0f0f1a 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Inter, sans-serif',
    }}>
      {/* Background decoration */}
      <div style={{
        position: 'fixed', top: '10%', left: '10%',
        width: 400, height: 400, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'fixed', bottom: '10%', right: '10%',
        width: 300, height: 300, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(168,85,247,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ width: '100%', maxWidth: 440, padding: '0 24px' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🛍️</div>
          <div style={{
            fontSize: 32, fontWeight: 800,
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            letterSpacing: '-1px',
          }}>RetailVerse</div>
          <div style={{ fontSize: 14, color: '#64748b', marginTop: 6 }}>
            Global Marketplace Ecosystem
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
          border: '1px solid #2d2d4e',
          borderRadius: 20,
          padding: 32,
          boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
        }}>
          {/* Tabs */}
          <div style={{
            display: 'flex', background: '#0f0f1a',
            borderRadius: 10, padding: 4, marginBottom: 28,
          }}>
            {['login', 'register'].map(t => (
              <button key={t} onClick={() => { setTab(t); setError(''); setSuccess('') }}
                style={{
                  flex: 1, padding: '10px',
                  background: tab === t
                    ? 'linear-gradient(135deg, #6366f1, #4f46e5)'
                    : 'transparent',
                  border: 'none', borderRadius: 8,
                  color: tab === t ? '#fff' : '#64748b',
                  fontSize: 14, fontWeight: tab === t ? 700 : 400,
                  cursor: 'pointer', transition: 'all 0.2s',
                  fontFamily: 'Inter, sans-serif',
                  textTransform: 'capitalize',
                }}>{t}</button>
            ))}
          </div>

          {error && (
            <div style={{
              background: '#3a1e1e', border: '1px solid #991b1b',
              borderRadius: 8, padding: '10px 14px',
              color: '#f87171', fontSize: 13, marginBottom: 16,
            }}>❌ {error}</div>
          )}

          {success && (
            <div style={{
              background: '#1e3a2e', border: '1px solid #065f46',
              borderRadius: 8, padding: '10px 14px',
              color: '#34d399', fontSize: 13, marginBottom: 16,
            }}>✅ {success}</div>
          )}

          <form onSubmit={tab === 'login' ? login : register}>
            {tab === 'register' && (
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Full Name</label>
                <input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required placeholder="John Doe"
                  style={inputStyle}
                />
              </div>
            )}
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required placeholder="you@example.com"
                style={inputStyle}
              />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>Password</label>
              <input
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required placeholder="••••••••"
                style={inputStyle}
              />
            </div>

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '13px',
              background: loading
                ? '#374151'
                : 'linear-gradient(135deg, #6366f1, #4f46e5)',
              border: 'none', borderRadius: 10,
              color: '#fff', fontSize: 15, fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'Inter, sans-serif',
              transition: 'all 0.2s',
            }}>
              {loading ? 'Please wait...' : tab === 'login' ? 'Login →' : 'Create Account →'}
            </button>
          </form>


        </div>
      </div>
    </div>
  )
}

const inputStyle = {
  background: '#0f0f1a',
  border: '1px solid #2d2d4e',
  borderRadius: 8,
  padding: '12px 14px',
  color: '#e2e8f0',
  fontSize: 14,
  width: '100%',
  fontFamily: 'Inter, sans-serif',
  outline: 'none',
  boxSizing: 'border-box',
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
