import { useEffect, useState } from 'react'
import './Header.css'

export default function Header({ title, onMenuToggle }) {
  const [dark, setDark] = useState(() => localStorage.getItem('mga_theme') === 'dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('mga_theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <header className="header">
      <button className="header-menu-btn" onClick={onMenuToggle} aria-label="Menu">
        ☰
      </button>
      <h1 className="header-title">{title}</h1>
      <button
        className="header-theme-btn"
        onClick={() => setDark(d => !d)}
        aria-label="Alternar tema"
        title={dark ? 'Modo claro' : 'Modo escuro'}
      >
        {dark ? '☀️' : '🌙'}
      </button>
    </header>
  )
}
