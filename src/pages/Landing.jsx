import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import './Landing.css'

export default function Landing() {
  const [modal, setModal] = useState(null) // 'gestor' | 'colaborador'
  const [gestorPwd, setGestorPwd] = useState('')
  const [collabName, setCollabName] = useState('')
  const [collabPwd, setCollabPwd] = useState('')
  const [collaborators, setCollaborators] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const openGestor = () => {
    setModal('gestor')
    setError('')
    setGestorPwd('')
  }

  const openColaborador = async () => {
    setModal('colaborador')
    setError('')
    setCollabName('')
    setCollabPwd('')
    const snap = await getDocs(query(collection(db, 'collaborators'), where('active', '==', true)))
    setCollaborators(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.name.localeCompare(b.name)))
  }

  const handleGestorLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const snap = await getDoc(doc(db, 'settings', 'main'))
      if (snap.exists() && snap.data().gestorPassword === gestorPwd) {
        login({ role: 'gestor', name: 'Gestor' })
        navigate('/dashboard')
      } else {
        setError('Senha incorreta.')
      }
    } catch {
      setError('Erro de conexão. Tente novamente.')
    }
    setLoading(false)
  }

  const handleCollabLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const collab = collaborators.find(c => c.id === collabName)
      if (!collab) { setError('Selecione um colaborador.'); setLoading(false); return }
      if (collab.password !== collabPwd) { setError('Senha incorreta.'); setLoading(false); return }
      login({ role: 'colaborador', collabId: collab.id, name: collab.name })
      navigate('/dashboard')
    } catch {
      setError('Erro de conexão. Tente novamente.')
    }
    setLoading(false)
  }

  return (
    <div className="landing">
      <div className="landing-content fade-in">
        <div className="landing-logo">
          <span className="logo-mga">MGA</span>
          <span className="logo-holding">Holding</span>
        </div>
        <div className="landing-srco">SRCO</div>
        <p className="landing-subtitle">Sistema de Reforço Comportamental Organizacional</p>

        <div className="landing-buttons">
          <button className="btn-landing btn-gestor" onClick={openGestor}>
            <span className="btn-icon">🎯</span>
            <div>
              <div className="btn-label">Gestor</div>
              <div className="btn-desc">Acesso completo ao sistema</div>
            </div>
          </button>
          <button className="btn-landing btn-colaborador" onClick={openColaborador}>
            <span className="btn-icon">👤</span>
            <div>
              <div className="btn-label">Colaborador</div>
              <div className="btn-desc">Acesse sua área pessoal</div>
            </div>
          </button>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setModal(null)}>✕</button>

            {modal === 'gestor' && (
              <>
                <h2 className="modal-title">🎯 Acesso Gestor</h2>
                <form onSubmit={handleGestorLogin}>
                  <div className="form-group">
                    <label>Senha</label>
                    <input
                      type="password"
                      value={gestorPwd}
                      onChange={e => setGestorPwd(e.target.value)}
                      placeholder="Digite a senha"
                      autoFocus
                    />
                  </div>
                  {error && <p className="form-error">{error}</p>}
                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? 'Entrando...' : 'Entrar'}
                  </button>
                </form>
              </>
            )}

            {modal === 'colaborador' && (
              <>
                <h2 className="modal-title">👤 Acesso Colaborador</h2>
                <form onSubmit={handleCollabLogin}>
                  <div className="form-group">
                    <label>Nome</label>
                    <select value={collabName} onChange={e => setCollabName(e.target.value)}>
                      <option value="">Selecione seu nome...</option>
                      {collaborators.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Senha</label>
                    <input
                      type="password"
                      value={collabPwd}
                      onChange={e => setCollabPwd(e.target.value)}
                      placeholder="Digite sua senha"
                    />
                  </div>
                  {error && <p className="form-error">{error}</p>}
                  <button type="submit" className="btn-primary" disabled={loading}>
                    {loading ? 'Entrando...' : 'Entrar'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
