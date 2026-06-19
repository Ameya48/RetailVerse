import React, { useState } from 'react'
import LoginPage from './pages/LoginPage'
import AdminApp from './AdminApp'
import UserApp from './UserApp'

export default function App() {
  const [session, setSession] = useState(null)
  // session = { token, userId, name, email, role: 'admin' | 'user' }

  if (!session) {
    return <LoginPage onLogin={setSession} />
  }

  if (session.role === 'admin') {
    return <AdminApp session={session} onLogout={() => setSession(null)} />
  }

  return <UserApp session={session} onLogout={() => setSession(null)} />
}
