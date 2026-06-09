import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, updateDoc, addDoc, deleteDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import './Organograma.css'

const EMOJIS = ['🏢','📣','🚚','🛒','⚖️','💻','🛍️','🔧','📦','🎨','📱','🏭','💼','🔬','📊']

export default function Organograma() {
  const { session } = useAuth()
  const isGestor = session?.role === 'gestor'
  const [depts, setDepts] = useState([])
  const [editing, setEditing] = useState(null)
  const [infoModal, setInfoModal] = useState(null)
  const [showNewForm, setShowNewForm] = useState(false)
  const [newDept, setNewDept] = useState({ name: '', emoji: '🏢', responsible: '', description: '' })

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'departments'), snap => {
      setDepts(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
    return unsub
  }, [])

  const save = async (id, data) => {
    await updateDoc(doc(db, 'departments', id), data)
    setEditing(null)
  }

  const addDept = async () => {
    if (!newDept.name.trim()) return
    await addDoc(collection(db, 'departments'), { ...newDept, subs: [], gerente: '' })
    setNewDept({ name: '', emoji: '🏢', responsible: '', description: '' })
    setShowNewForm(false)
  }

  const removeDept = async (id) => {
    if (!confirm('Remover este departamento?')) return
    await deleteDoc(doc(db, 'departments', id))
  }

  return (
    <div className="organograma fade-in">
      <div className="org-header">
        <p className="org-subtitle">{depts.length} departamentos · {depts.reduce((a, d) => a + (d.subs?.length || 0), 0)} subdivisões</p>
        {isGestor && (
          <button className="btn-add" onClick={() => setShowNewForm(true)}>+ Novo Departamento</button>
        )}
      </div>

      <div className="dept-grid">
        {depts.map(dept => (
          <DeptCard
            key={dept.id}
            dept={dept}
            isGestor={isGestor}
            onEdit={() => setEditing(dept)}
            onInfo={() => setInfoModal(dept)}
            onRemove={() => removeDept(dept.id)}
          />
        ))}
      </div>

      {/* Edit modal */}
      {editing && (
        <EditModal dept={editing} onSave={save} onClose={() => setEditing(null)} />
      )}

      {/* Info modal */}
      {infoModal && (
        <div className="modal-overlay" onClick={() => setInfoModal(null)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setInfoModal(null)}>✕</button>
            <h2 className="modal-title">{infoModal.emoji} {infoModal.name}</h2>
            {infoModal.responsible && <p className="info-resp">Responsável: <strong>{infoModal.responsible}</strong></p>}
            {infoModal.gerente && <p className="info-resp">Gerente: <strong>{infoModal.gerente}</strong></p>}
            <p className="info-desc">{infoModal.description || 'Sem descrição cadastrada.'}</p>
          </div>
        </div>
      )}

      {/* New dept form */}
      {showNewForm && (
        <div className="modal-overlay" onClick={() => setShowNewForm(false)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowNewForm(false)}>✕</button>
            <h2 className="modal-title">Novo Departamento</h2>
            <div className="form-group">
              <label>Emoji</label>
              <div className="emoji-picker">
                {EMOJIS.map(e => (
                  <button key={e} className={`emoji-opt${newDept.emoji === e ? ' selected' : ''}`}
                    onClick={() => setNewDept(d => ({ ...d, emoji: e }))}>{e}</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Nome</label>
              <input value={newDept.name} onChange={e => setNewDept(d => ({ ...d, name: e.target.value }))} placeholder="Nome do departamento" />
            </div>
            <div className="form-group">
              <label>Responsável</label>
              <input value={newDept.responsible} onChange={e => setNewDept(d => ({ ...d, responsible: e.target.value }))} placeholder="Nome do responsável" />
            </div>
            <div className="form-group">
              <label>Descrição</label>
              <textarea value={newDept.description} onChange={e => setNewDept(d => ({ ...d, description: e.target.value }))} placeholder="Descrição do departamento" rows={3} />
            </div>
            <button className="btn-primary" onClick={addDept}>Criar Departamento</button>
          </div>
        </div>
      )}
    </div>
  )
}

function DeptCard({ dept, isGestor, onEdit, onInfo, onRemove }) {
  return (
    <div className="dept-card">
      <div className="dept-card-header">
        <span className="dept-emoji">{dept.emoji || '🏢'}</span>
        <div className="dept-card-actions">
          <button className="card-btn" onClick={onInfo} title="Informações">ℹ</button>
          {isGestor && <button className="card-btn" onClick={onEdit} title="Editar">✏️</button>}
          {isGestor && <button className="card-btn danger" onClick={onRemove} title="Remover">🗑</button>}
        </div>
      </div>
      <div className="dept-name">{dept.name}</div>
      {dept.responsible && <div className="dept-resp">👤 {dept.responsible}</div>}
      {dept.gerente && <div className="dept-resp">🎯 {dept.gerente}</div>}
      {dept.subs?.length > 0 && (
        <div className="dept-subs">
          {dept.subs.map((s, i) => <span key={i} className="sub-tag">{s}</span>)}
        </div>
      )}
    </div>
  )
}

function EditModal({ dept, onSave, onClose }) {
  const [form, setForm] = useState({ ...dept })
  const [newSub, setNewSub] = useState('')

  const addSub = () => {
    if (!newSub.trim()) return
    setForm(f => ({ ...f, subs: [...(f.subs || []), newSub.trim()] }))
    setNewSub('')
  }

  const removeSub = (i) => setForm(f => ({ ...f, subs: f.subs.filter((_, idx) => idx !== i) }))

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal fade-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h2 className="modal-title">Editar Departamento</h2>

        <div className="form-group">
          <label>Emoji</label>
          <div className="emoji-picker">
            {EMOJIS.map(e => (
              <button key={e} className={`emoji-opt${form.emoji === e ? ' selected' : ''}`}
                onClick={() => setForm(f => ({ ...f, emoji: e }))}>{e}</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>Nome</label>
          <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        </div>
        <div className="form-group">
          <label>Responsável</label>
          <input value={form.responsible || ''} onChange={e => setForm(f => ({ ...f, responsible: e.target.value }))} />
        </div>
        <div className="form-group">
          <label>Descrição</label>
          <textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
        </div>

        <div className="form-group">
          <label>Subdivisões</label>
          <div className="subs-list">
            {(form.subs || []).map((s, i) => (
              <span key={i} className="sub-tag editable">
                {s} <button onClick={() => removeSub(i)}>✕</button>
              </span>
            ))}
          </div>
          <div className="sub-input-row">
            <input value={newSub} onChange={e => setNewSub(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addSub()}
              placeholder="Nova subdivisão..." />
            <button className="btn-add-sm" onClick={addSub}>+</button>
          </div>
        </div>

        <button className="btn-primary" onClick={() => onSave(dept.id, form)}>Salvar</button>
      </div>
    </div>
  )
}
