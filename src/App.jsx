import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider } from './context/AuthContext'
import { runSeedIfNeeded } from './seed'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Organograma from './modules/organograma/Organograma'
import Piramide from './modules/organograma/Piramide'
import Colaboradores from './modules/colaboradores/Colaboradores'
import Metas from './modules/srco/Metas'
import Ranking from './modules/ranking/Ranking'
import UCoins from './modules/ucoins/UCoins'
import Configuracoes from './modules/config/Configuracoes'
import './styles/global.css'

function SeedRunner() {
  useEffect(() => { runSeedIfNeeded() }, [])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <SeedRunner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<Layout />}>
            <Route path="/dashboard"     element={<Dashboard />} />
            <Route path="/organograma"   element={<Organograma />} />
            <Route path="/piramide"      element={<Piramide />} />
            <Route path="/colaboradores" element={<Colaboradores />} />
            <Route path="/metas"         element={<Metas />} />
            <Route path="/ranking"       element={<Ranking />} />
            <Route path="/ucoins"        element={<UCoins />} />
            <Route path="/configuracoes" element={<Configuracoes />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
