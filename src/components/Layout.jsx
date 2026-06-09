import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'
import Header from './Header'
import './Layout.css'

const PAGE_TITLES = {
  '/dashboard':     'Dashboard',
  '/organograma':   'Organograma',
  '/piramide':      'Pirâmide Hierárquica',
  '/colaboradores': 'Colaboradores',
  '/metas':         'Metas',
  '/ranking':       'Ranking',
  '/ucoins':        'U Coins',
  '/configuracoes': 'Configurações',
}

export default function Layout() {
  const { session } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!session) return <Navigate to="/" replace />

  const title = PAGE_TITLES[location.pathname] || 'MGA SRCO'

  return (
    <div className="layout">
      <div className={`sidebar-overlay${sidebarOpen ? ' open' : ''}`} onClick={() => setSidebarOpen(false)} />
      <div className={`sidebar-wrapper${sidebarOpen ? ' open' : ''}`}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>
      <div className="layout-main">
        <Header title={title} onMenuToggle={() => setSidebarOpen(o => !o)} />
        <main className="layout-content fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
