import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, updateDoc, addDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import { Navigate } from 'react-router-dom'
import './Colaboradores.css'

export default function Colaboradores() {
  const { session } = useAuth()
  if (session?.role !== 'gestor') return <Navigate to="/dashboard" replace />

  const [collabs, setCollabs] = useState([])
  const [depts, setDepts] = useState([])
  const [showNew, setShowNew] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const u1 = onSnapshot(collection(db, 'collaborators'), s =>
      setCollabs(s.docs.map(d => ({ id: d.id, ...d.data() }))))
    const u2 = onSnapshot(collection(db, 'departments'), s =>
      setDepts(s.docs.map(d => ({ id: d.id, ...d.data() }))))
    return () => { u1(); u2() }
  }, [])

  const toggleActive = async (collab) => {
    await updateDoc(doc(db, 'collaborators', collab.id), { active: !collab.active })
  }

  const filtered = collabs.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.dept?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="colaboradores fade-in">
      <div className="colab-header">
        <input className="colab-search" placeholder="Buscar colaborador..." value={search}
          onChange={e => setSearch(e.target.value)} />
        <button className="btn-add" onClick={() => setShowNew(true)}>+ Novo Colaborador</button>
      </div>

      <div className="colab-table-wrap">
        <table className="colab-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Cargo</th>
              <th>Departamento</th>
              <th>U Coins</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr key={c.id} className={!c.active ? 'row-inactive' : ''}>
                <td>
                  <div className="colab-name-cell">
                    <div className="colab-avatar">{c.name.charAt(0)}</div>
                    {c.name}
                  </div>
                </td>
                <td className="text-secondary">{c.role}</td>
                <td className="text-secondary">{c.dept}</td>
                <td><span className="mono coins-badge">🪙 {c.coins || 0}</span></td>
                <td>
                  <span className={`status-badge ${c.active ? 'active' : 'inactive'}`}>
                    {c.active ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button className="row-btn" onClick={() => setEditing(c)}>✏️ Editar</button>
                    <button className="row-btn" onClick={() => toggleActive(c)}>
                      {c.active ? '⏸ Desativar' : '▶ Ativar'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(showNew || editing) && (
        <ColabModal
          collab={editing}
          depts={depts}
          onClose={() => { setShowNew(false); setEditing(null) }}
        />
      )}
    </div>
  )
}

function ColabModal({ collab, depts, onClose }) {
  const isNew = !collab
  const [form, setForm] = useState(collab || { name: '', role: '', dept: '', password: '', active: true, coins: 0, coinsLog: [] })

  const save = async () => {
    if (!form.name.trim()) return
    if (isNew) {
      await addDoc(collection(db, 'collaborators'), form)
    } else {
      await updateDoc(doc(db, 'collaborators', collab.id), form)
    }
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal fade-in" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h2 className="modal-title">{isNew ? 'Novo Colaborador' : 'Editar Colaborador'}</h2>

        <div className="form-group">
          <label>Nome completo</label>
          <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        </div>
        <div className="form-group">
          <label>Cargo</label>
          <input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} />
        </div>
        <div className="form-group">
          <label>Departamento</label>
          <select value={form.dept} onChange={e => setForm(f => ({ ...f, dept: e.target.value }))}>
            <option value="">Selecione...</option>
            {depts.map(d => <option key={d.id} value={d.name}>{d.emoji} {d.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Senha</label>
          <input value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Senha de acesso" />
        </div>

        <button className="btn-primary" onClick={save}>
          {isNew ? 'Criar Colaborador' : 'Salvar Alterações'}
        </button>
      </div>
    </div>
  )
}
