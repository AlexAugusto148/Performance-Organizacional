import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import { Navigate } from 'react-router-dom'
import './Configuracoes.css'

export default function Configuracoes() {
  const { session } = useAuth()
  if (session?.role !== 'gestor') return <Navigate to="/dashboard" replace />

  const [gestorPwd, setGestorPwd] = useState('')
  const [newGestorPwd, setNewGestorPwd] = useState('')
  const [currentMonth, setCurrentMonth] = useState('')
  const [newMonth, setNewMonth] = useState('')
  const [collabs, setCollabs] = useState([])
  const [pwdMap, setPwdMap] = useState({})
  const [saved, setSaved] = useState('')

  useEffect(() => {
    getDoc(doc(db, 'settings', 'main')).then(s => {
      setCurrentMonth(s.data()?.currentMonth || '')
      setNewMonth(s.data()?.currentMonth || '')
    })
    const unsub = onSnapshot(collection(db, 'collaborators'), s => {
      const list = s.docs.map(d => ({ id: d.id, ...d.data() }))
      setCollabs(list)
      const map = {}
      list.forEach(c => { map[c.id] = c.password })
      setPwdMap(map)
    })
    return unsub
  }, [])

  const flash = (msg) => { setSaved(msg); setTimeout(() => setSaved(''), 2500) }

  const saveGestorPwd = async () => {
    if (!newGestorPwd.trim()) return
    await updateDoc(doc(db, 'settings', 'main'), { gestorPassword: newGestorPwd })
    setNewGestorPwd('')
    flash('Senha do gestor atualizada!')
  }

  const saveMonth = async () => {
    await updateDoc(doc(db, 'settings', 'main'), { currentMonth: newMonth })
    setCurrentMonth(newMonth)
    flash('Ciclo atualizado!')
  }

  const saveCollabPwd = async (id) => {
    if (!pwdMap[id]?.trim()) return
    await updateDoc(doc(db, 'collaborators', id), { password: pwdMap[id] })
    flash('Senha atualizada!')
  }

  return (
    <div className="configuracoes fade-in">
      {saved && <div className="flash-msg">✅ {saved}</div>}

      <div className="config-section">
        <h2 className="config-title">🔑 Senha do Gestor</h2>
        <div className="config-row">
          <input
            type="password"
            placeholder="Nova senha do gestor..."
            value={newGestorPwd}
            onChange={e => setNewGestorPwd(e.target.value)}
          />
          <button className="btn-save" onClick={saveGestorPwd}>Salvar</button>
        </div>
      </div>

      <div className="config-section">
        <h2 className="config-title">📅 Ciclo Atual</h2>
        <p className="config-sub">Ciclo atual: <strong className="mono">{currentMonth}</strong></p>
        <div className="config-row">
          <input
            type="month"
            value={newMonth}
            onChange={e => setNewMonth(e.target.value)}
          />
          <button className="btn-save" onClick={saveMonth}>Atualizar Ciclo</button>
        </div>
      </div>

      <div className="config-section">
        <h2 className="config-title">👥 Senhas dos Colaboradores</h2>
        <div className="pwd-table">
          {collabs.map(c => (
            <div key={c.id} className="pwd-row">
              <div className="pwd-name">
                <div className="pwd-avatar">{c.name.charAt(0)}</div>
                <div>
                  <div className="pwd-collab-name">{c.name}</div>
                  <div className="pwd-dept">{c.dept}</div>
                </div>
              </div>
              <div className="pwd-input-row">
                <input
                  type="text"
                  value={pwdMap[c.id] || ''}
                  onChange={e => setPwdMap(m => ({ ...m, [c.id]: e.target.value }))}
                  placeholder="Senha..."
                />
                <button className="btn-save-sm" onClick={() => saveCollabPwd(c.id)}>✓</button>
              </div>
              <span className={`status-dot ${c.active ? 'active' : 'inactive'}`} title={c.active ? 'Ativo' : 'Inativo'} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
