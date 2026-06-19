import React, { useEffect, useState } from 'react'
import { userAPI } from '../api'

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showReg, setShowReg] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [msg, setMsg] = useState({ text: '', type: 'success' })
  const [regForm, setRegForm] = useState({ name: '', email: '', password: '' })
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [token, setToken] = useState(null)

  const load = async () => {
    try {
      const res = await userAPI.get('/users')
      setUsers(res.data || [])
    } catch { setUsers([]) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const register = async (e) => {
    e.preventDefault()
    try {
      const res = await userAPI.post('/users/register', regForm)
      setMsg({ text: `✅ Registered! User ID: ${res.data.user_id}`, type: 'success' })
      setRegForm({ name: '', email: '', password: '' })
      setShowReg(false)
      load()
    } catch (err) {
      setMsg({ text: '❌ ' + (err.response?.data?.detail || 'Registration failed'), type: 'error' })
    }
    setTimeout(() => setMsg({ text: '', type: 'success' }), 4000)
  }

  const login = async (e) => {
    e.preventDefault()
    try {
      const res = await userAPI.post('/users/login', loginForm)
      setToken({ token: res.data.access_token, user_id: res.data.user_id })
      setMsg({ text: `✅ Login successful! User ID: ${res.data.user_id}`, type: 'success' })
      setLoginForm({ email: '', password: '' })
      setShowLogin(false)
    } catch (err) {
      setMsg({ text: '❌ ' + (err.response?.data?.detail || 'Invalid credentials'), type: 'error' })
    }
    setTimeout(() => setMsg({ text: '', type: 'success' }), 5000)
  }

  const msgColors = {
    success: { bg: '#1e3a2e', border: '#065f46', text: '#34d399' },
    error:   { bg: '#3a1e1e', border: '#991b1b', text: '#f87171' },
  }

  const avatarColor = (name) => {
    const colors = ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#3b82f6']
    return colors[name?.charCodeAt(0) % colors.length] || '#6366f1'
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>👤 Users</h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>{users.length} registered accounts</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => { setShowLogin(!showLogin); setShowReg(false) }} style={btnStyle('#3b82f6')}>
            {showLogin ? '✕ Cancel' : '🔑 Login'}
          </button>
          <button onClick={() => { setShowReg(!showReg); setShowLogin(false) }} style={btnStyle('#6366f1')}>
            {showReg ? '✕ Cancel' : '+ Register User'}
          </button>
        </div>
      </div>

      {msg.text && (
        <div style={{
          background: msgColors[msg.type].bg,
          border: `1px solid ${msgColors[msg.type].border}`,
          borderRadius: 10, padding: '12px 16px', marginBottom: 20,
          color: msgColors[msg.type].text, fontSize: 14,
        }}>{msg.text}</div>
      )}

      {/* Token display */}
      {token && (
        <div style={{ background: '#1a1a2e', border: '1px solid #312e81', borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>
            🔐 Active Session Token
          </div>
          <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#a78bfa', wordBreak: 'break-all', background: '#0f0f1a', padding: 10, borderRadius: 6 }}>
            {token.token}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>User ID: <span style={{ color: '#a5b4fc' }}>{token.user_id}</span></div>
          <button onClick={() => setToken(null)} style={{ marginTop: 8, background: 'transparent', border: '1px solid #475569', color: '#94a3b8', borderRadius: 6, padding: '4px 12px', fontSize: 12, cursor: 'pointer', fontFamily: 'Inter' }}>Clear</button>
        </div>
      )}

      {showReg && (
        <form onSubmit={register} style={{ background: '#1e1e3a', border: '1px solid #6366f155', borderRadius: 16, padding: 24, marginBottom: 24 }}>
          <h3 style={{ color: '#a5b4fc', marginBottom: 16, fontSize: 15, fontWeight: 700 }}>Register New User</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
            {[['name', 'Full Name', 'text'], ['email', 'Email Address', 'email'], ['password', 'Password', 'password']].map(([k, label, type]) => (
              <div key={k}>
                <label style={labelStyle}>{label}</label>
                <input type={type} value={regForm[k]} onChange={e => setRegForm({ ...regForm, [k]: e.target.value })}
                  required placeholder={label} style={inputStyle} />
              </div>
            ))}
          </div>
          <button type="submit" style={{ ...btnStyle('#6366f1'), marginTop: 16 }}>Register</button>
        </form>
      )}

      {showLogin && (
        <form onSubmit={login} style={{ background: '#1e1e3a', border: '1px solid #3b82f655', borderRadius: 16, padding: 24, marginBottom: 24 }}>
          <h3 style={{ color: '#60a5fa', marginBottom: 16, fontSize: 15, fontWeight: 700 }}>Login</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Email</label>
              <input type="email" value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })}
                required placeholder="Email" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <input type="password" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                required placeholder="Password" style={inputStyle} />
            </div>
          </div>
          <button type="submit" style={{ ...btnStyle('#3b82f6'), marginTop: 16 }}>Login</button>
        </form>
      )}

      {/* Users grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>Loading users...</div>
      ) : users.length === 0 ? (
        <div style={{
          background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16,
          padding: 60, textAlign: 'center', color: '#475569',
        }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>👤</div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>No users yet</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Register a user to get started</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {users.map(u => (
            <div key={u.id} style={{
              background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
              border: '1px solid #2d2d4e',
              borderRadius: 16,
              padding: 20,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                background: `linear-gradient(135deg, ${avatarColor(u.name)}, ${avatarColor(u.name)}88)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20, fontWeight: 800, color: '#fff', flexShrink: 0,
              }}>
                {u.name?.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: '#e2e8f0', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</div>
                <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#475569', marginTop: 4 }}>{u.id}</div>
              </div>
            </div>
          ))}
        </div>
      )}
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
