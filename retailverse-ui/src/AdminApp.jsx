import React, { useState } from 'react'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Orders from './pages/Orders'
import Payments from './pages/Payments'
import Users from './pages/Users'

export default function AdminApp({ session, onLogout }) {
  const [page, setPage] = useState('dashboard')

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <Dashboard />
      case 'products':  return <Products />
      case 'orders':    return <Orders />
      case 'payments':  return <Payments />
      case 'users':     return <Users />
      default:          return <Dashboard />
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar active={page} onNavigate={setPage} session={session} onLogout={onLogout} />
      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        {renderPage()}
      </main>
    </div>
  )
}
