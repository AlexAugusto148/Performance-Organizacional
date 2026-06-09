import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Sidebar.css'

const GESTOR_MENU = [
  { to: '/dashboard',      icon: '📊', label: 'Dashboard' },
  { to: '/organograma',    icon: '🏢', label: 'Organograma' },
  { to: '/piramide',       icon: '🔺', label: 'Pirâmide' },
  { to: '/colaboradores',  icon: '👥', label: 'Colaboradores' },
  { to: '/metas',          icon: '🎯', label: 'Metas' },
  { to: '/ranking',        icon: '🏆', label: 'Ranking' },
  { to: '/ucoins',         icon: '🪙', label: 'U Coins' },
  { to: '/configuracoes',  icon: '⚙️', label: 'Configurações' },
]

const COLABORADOR_MENU = [
  { to: '/dashboard',   icon: '📊', label: 'Dashboard' },
  { to: '/organograma', icon: '🏢', label: 'Organograma' },
  { to: '/piramide',    icon: '🔺', label: 'Pirâmide' },
  { to: '/metas',       icon: '🎯', label: 'Metas' },
  { to: '/ucoins',      icon: '🪙', label: 'U Coins' },
]

export default function Sidebar({ onClose }) {
  const { session, logout } = useAuth()
  const menu = session?.role === 'gestor' ? GESTOR_MENU : COLABORADOR_MENU

  return (
    <nav className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-mga">MGA</span>
        <span className="sidebar-srco">SRCO</span>
      </div>

      <div className="sidebar-user">
        <div className="sidebar-user-role">
          {session?.role === 'gestor' ? '🎯 Gestor' : '👤 Colaborador'}
        </div>
        <div className="sidebar-user-name">{session?.name}</div>
      </div>

      <ul className="sidebar-menu">
        {menu.map(item => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              onClick={onClose}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="sidebar-footer">
        <div className="sidebar-uloja">
          <span>🛍️</span>
          <div>
            <div className="uloja-name">U Loja</div>
            <div className="uloja-status">Em Estruturação</div>
          </div>
        </div>
        <button className="sidebar-logout" onClick={logout}>
          Sair
        </button>
      </div>
    </nav>
  )
}
