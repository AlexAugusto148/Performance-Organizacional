import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import './Piramide.css'

export default function Piramide() {
  const { session } = useAuth()
  const isGestor = session?.role === 'gestor'
  const [tab, setTab] = useState('estrategico')
  const [partners, setPartners] = useState([])
  const [depts, setDepts] = useState([])
  const [collabs, setCollabs] = useState([])

  useEffect(() => {
    const u1 = onSnapshot(collection(db, 'partners'), s => setPartners(s.docs.map(d => ({ id: d.id, ...d.data() }))))
    const u2 = onSnapshot(collection(db, 'departments'), s => setDepts(s.docs.map(d => ({ id: d.id, ...d.data() }))))
    const u3 = onSnapshot(collection(db, 'collaborators'), s => setCollabs(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active)))
    return () => { u1(); u2(); u3() }
  }, [])

  return (
    <div className="piramide fade-in">
      <div className="piramide-tabs">
        {['estrategico', 'tatico', 'operacional'].map(t => (
          <button key={t} className={`ptab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
            {t === 'estrategico' ? '⭐ Estratégico' : t === 'tatico' ? '🎯 Tático' : '⚙️ Operacional'}
          </button>
        ))}
      </div>

      {tab === 'estrategico' && <Estrategico partners={partners} depts={depts} isGestor={isGestor} />}
      {tab === 'tatico' && <Tatico depts={depts} isGestor={isGestor} />}
      {tab === 'operacional' && <Operacional depts={depts} collabs={collabs} isGestor={isGestor} />}
    </div>
  )
}

function Estrategico({ partners, depts, isGestor }) {
  const [editing, setEditing] = useState(null)

  const savePartner = async (id, data) => {
    await updateDoc(doc(db, 'partners', id), data)
    setEditing(null)
  }

  return (
    <div className="nivel-section">
      <div className="nivel-label">Nível Estratégico — Sócios Diretores</div>
      <div className="socios-grid">
        {partners.map(p => (
          <div key={p.id} className="socio-card">
            <div className="socio-avatar">{p.name.charAt(0)}</div>
            <div className="socio-name">{p.name}</div>
            {p.assignedDepts?.length > 0 && (
              <div className="socio-depts">
                {p.assignedDepts.map((d, i) => <span key={i} className="sub-tag">{d}</span>)}
              </div>
            )}
            {isGestor && (
              <button className="btn-edit-sm" onClick={() => setEditing(p)}>Editar</button>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setEditing(null)}>✕</button>
            <h2 className="modal-title">Editar Sócio</h2>
            <EditPartnerForm partner={editing} depts={depts} onSave={savePartner} />
          </div>
        </div>
      )}
    </div>
  )
}

function EditPartnerForm({ partner, depts, onSave }) {
  const [name, setName] = useState(partner.name)
  const [selected, setSelected] = useState(partner.assignedDepts || [])

  const toggle = (deptName) => {
    setSelected(s => s.includes(deptName) ? s.filter(d => d !== deptName) : [...s, deptName])
  }

  return (
    <>
      <div className="form-group">
        <label>Nome</label>
        <input value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label>Departamentos Associados</label>
        <div className="dept-check-list">
          {depts.map(d => (
            <label key={d.id} className="check-row">
              <input type="checkbox" checked={selected.includes(d.name)} onChange={() => toggle(d.name)} />
              {d.emoji} {d.name}
            </label>
          ))}
        </div>
      </div>
      <button className="btn-primary" onClick={() => onSave(partner.id, { name, assignedDepts: selected })}>
        Salvar
      </button>
    </>
  )
}

function Tatico({ depts, isGestor }) {
  const saveGerente = async (id, gerente) => {
    await updateDoc(doc(db, 'departments', id), { gerente })
  }

  return (
    <div className="nivel-section">
      <div className="nivel-label">Nível Tático — Gerentes por Departamento</div>
      <div className="tatico-grid">
        {depts.map(d => (
          <div key={d.id} className="tatico-card">
            <div className="tatico-emoji">{d.emoji}</div>
            <div className="tatico-dept">{d.name}</div>
            {isGestor ? (
              <EditableField
                value={d.gerente || ''}
                placeholder="Nome do gerente..."
                onSave={v => saveGerente(d.id, v)}
              />
            ) : (
              <div className="tatico-gerente">{d.gerente || <em className="empty-field">Não definido</em>}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function EditableField({ value, placeholder, onSave }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value)

  const commit = () => { onSave(val); setEditing(false) }

  if (editing) {
    return (
      <div className="inline-edit">
        <input autoFocus value={val} onChange={e => setVal(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false) }}
          placeholder={placeholder} />
        <button className="inline-save" onClick={commit}>✓</button>
      </div>
    )
  }

  return (
    <div className="tatico-gerente editable" onClick={() => setEditing(true)}>
      {value || <em className="empty-field">{placeholder}</em>}
      <span className="edit-hint">✏️</span>
    </div>
  )
}

function Operacional({ depts, collabs, isGestor }) {
  return (
    <div className="nivel-section">
      <div className="nivel-label">Nível Operacional — Colaboradores por Departamento</div>
      <div className="operacional-list">
        {depts.map(d => {
          const members = collabs.filter(c => c.dept === d.name)
          return (
            <div key={d.id} className="op-dept-block">
              <div className="op-dept-header">
                <span>{d.emoji} {d.name}</span>
                {d.gerente && <span className="op-gerente-badge">🎯 {d.gerente}</span>}
              </div>
              <div className="op-members">
                {d.gerente && (
                  <div className="op-member manager">
                    <div className="member-avatar">{d.gerente.charAt(0)}</div>
                    <div>
                      <div className="member-name">{d.gerente}</div>
                      <div className="member-role">Gerente</div>
                    </div>
                    <span className="badge-gerente">Gerente</span>
                  </div>
                )}
                {members.filter(c => c.name !== d.gerente).map(c => (
                  <div key={c.id} className="op-member">
                    <div className="member-avatar">{c.name.charAt(0)}</div>
                    <div>
                      <div className="member-name">{c.name}</div>
                      <div className="member-role">{c.role}</div>
                    </div>
                  </div>
                ))}
                {members.length === 0 && !d.gerente && (
                  <p className="empty-dept">Nenhum colaborador neste departamento.</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
