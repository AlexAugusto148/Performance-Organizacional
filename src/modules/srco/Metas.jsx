import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import './Metas.css'

const GOAL_TEMPLATES = {
  bronze: [
    { title: 'Meta Bronze 1', desc: 'Descrição da meta Bronze 1', locked: false },
    { title: 'Meta Bronze 2', desc: 'Descrição da meta Bronze 2', locked: false },
    { title: 'Meta Bronze 3', desc: 'Descrição da meta Bronze 3', locked: false },
    { title: 'Meta Bronze 4', desc: 'Descrição da meta Bronze 4', locked: true },
    { title: 'Meta Bronze 5', desc: 'Descrição da meta Bronze 5', locked: true },
  ],
  prata: [
    { title: 'Meta Prata 1', desc: 'Descrição da meta Prata 1', locked: false },
    { title: 'Meta Prata 2', desc: 'Descrição da meta Prata 2', locked: false },
    { title: 'Meta Prata 3', desc: 'Descrição da meta Prata 3', locked: true },
  ],
  ouro: [
    { title: 'Meta Ouro', desc: 'Descrição da meta Ouro', locked: false },
  ],
}

function makeDefaultCycle() {
  return {
    goals: {
      bronze: GOAL_TEMPLATES.bronze.map(g => ({ ...g, status: 'pending', selfStatus: false, evidence: '' })),
      prata:  GOAL_TEMPLATES.prata.map(g => ({ ...g, status: 'pending', selfStatus: false, evidence: '' })),
      ouro:   GOAL_TEMPLATES.ouro.map(g => ({ ...g, status: 'pending', selfStatus: false, evidence: '' })),
    },
    rpts: [
      { done: false, selfDone: false, link: '' },
      { done: false, selfDone: false, link: '' },
      { done: false, selfDone: false, link: '' },
      { done: false, selfDone: false, link: '' },
    ],
    pens: [],
    notes: '',
  }
}

export default function Metas() {
  const { session } = useAuth()
  const isGestor = session?.role === 'gestor'
  const [collabs, setCollabs] = useState([])
  const [selectedCollab, setSelectedCollab] = useState(null)
  const [cycle, setCycle] = useState(null)
  const [currentMonth, setCurrentMonth] = useState('')
  const [infoGoal, setInfoGoal] = useState(null)
  const [addPen, setAddPen] = useState(false)
  const [penForm, setPenForm] = useState({ type: 'Atraso Leve', points: -1, justificativa: '' })
  const [editGoal, setEditGoal] = useState(null)

  useEffect(() => {
    getDoc(doc(db, 'settings', 'main')).then(s => setCurrentMonth(s.data()?.currentMonth || ''))
    if (!isGestor) {
      setSelectedCollab({ id: session.collabId, name: session.name })
    }
    const unsub = onSnapshot(collection(db, 'collaborators'), s =>
      setCollabs(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active)))
    return unsub
  }, [])

  useEffect(() => {
    if (!selectedCollab || !currentMonth) return
    const cycleId = `${selectedCollab.id}_${currentMonth}`
    const unsub = onSnapshot(doc(db, 'cycles', cycleId), async snap => {
      if (snap.exists()) {
        setCycle(snap.data())
      } else {
        const defaultCycle = makeDefaultCycle()
        await setDoc(doc(db, 'cycles', cycleId), defaultCycle)
        setCycle(defaultCycle)
      }
    })
    return unsub
  }, [selectedCollab, currentMonth])

  const updateCycle = async (updates) => {
    const cycleId = `${selectedCollab.id}_${currentMonth}`
    await updateDoc(doc(db, 'cycles', cycleId), updates)
  }

  const setGoalStatus = async (cat, idx, status) => {
    const goals = { ...cycle.goals }
    goals[cat] = [...goals[cat]]
    goals[cat][idx] = { ...goals[cat][idx], status }
    await updateCycle({ goals })
  }

  const setSelfStatus = async (cat, idx, val) => {
    const goals = { ...cycle.goals }
    goals[cat] = [...goals[cat]]
    goals[cat][idx] = { ...goals[cat][idx], selfStatus: val }
    await updateCycle({ goals })
  }

  const setEvidence = async (cat, idx, evidence) => {
    const goals = { ...cycle.goals }
    goals[cat] = [...goals[cat]]
    goals[cat][idx] = { ...goals[cat][idx], evidence }
    await updateCycle({ goals })
  }

  const toggleLock = async (cat, idx) => {
    const goals = { ...cycle.goals }
    goals[cat] = [...goals[cat]]
    goals[cat][idx] = { ...goals[cat][idx], locked: !goals[cat][idx].locked }
    await updateCycle({ goals })
  }

  const setRpt = async (idx, field, value) => {
    const rpts = [...cycle.rpts]
    rpts[idx] = { ...rpts[idx], [field]: value }
    await updateCycle({ rpts })
  }

  const addPenalty = async () => {
    const pens = [...(cycle.pens || []), { ...penForm, date: new Date().toISOString() }]
    await updateCycle({ pens })
    setAddPen(false)
    setPenForm({ type: 'Atraso Leve', points: -1, justificativa: '' })
  }

  const saveGoalEdit = async (cat, idx, data) => {
    const goals = { ...cycle.goals }
    goals[cat] = [...goals[cat]]
    goals[cat][idx] = { ...goals[cat][idx], ...data }
    await updateCycle({ goals })
    setEditGoal(null)
  }

  if (!isGestor && !cycle) return <div className="page-loading">Carregando metas...</div>

  return (
    <div className="metas fade-in">
      {isGestor && (
        <div className="metas-collab-select">
          <label>Colaborador:</label>
          <select value={selectedCollab?.id || ''} onChange={e => {
            const c = collabs.find(c => c.id === e.target.value)
            setSelectedCollab(c || null)
            setCycle(null)
          }}>
            <option value="">Selecione...</option>
            {collabs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      )}

      {!selectedCollab && <p className="empty-state">Selecione um colaborador para ver as metas.</p>}

      {selectedCollab && cycle && (
        <>
          {/* Goals */}
          {[
            { cat: 'bronze', label: '🥉 Bronze', pts: 5, color: 'bronze' },
            { cat: 'prata',  label: '🥈 Prata',  pts: 10, color: 'prata' },
            { cat: 'ouro',   label: '🥇 Ouro',   pts: 25, color: 'ouro' },
          ].map(({ cat, label, pts, color }) => (
            <div key={cat} className="goal-section">
              <div className="goal-section-header">
                <span className={`goal-cat-label ${color}`}>{label}</span>
                <span className="goal-pts-info">{pts} pts cada</span>
              </div>
              <div className="goals-list">
                {(cycle.goals?.[cat] || []).map((goal, idx) => (
                  <GoalCard
                    key={idx}
                    goal={goal}
                    idx={idx}
                    cat={cat}
                    isGestor={isGestor}
                    onInfo={() => setInfoGoal({ ...goal, cat, idx })}
                    onStatusChange={s => setGoalStatus(cat, idx, s)}
                    onSelfToggle={() => setSelfStatus(cat, idx, !goal.selfStatus)}
                    onToggleLock={() => toggleLock(cat, idx)}
                    onEdit={() => setEditGoal({ ...goal, cat, idx })}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* Relatórios */}
          <div className="goal-section">
            <div className="goal-section-header">
              <span className="goal-cat-label relatorio">📊 Relatórios Semanais</span>
            </div>
            <div className="rpts-grid">
              {(cycle.rpts || []).map((rpt, i) => (
                <div key={i} className={`rpt-card${i === 3 ? ' special' : ''}`}>
                  <div className="rpt-header">
                    <span className="rpt-label">Semana {i + 1} {i === 3 ? '⭐' : ''}</span>
                    <span className="rpt-pts mono">{i === 3 ? '10' : '5'} pts</span>
                  </div>
                  <input
                    className="rpt-link"
                    placeholder="Cole o link do documento..."
                    value={rpt.link || ''}
                    onChange={e => setRpt(i, 'link', e.target.value)}
                    readOnly={isGestor}
                  />
                  {rpt.link && <a href={rpt.link} target="_blank" rel="noreferrer" className="rpt-open">🔗 Abrir</a>}
                  <div className="rpt-checks">
                    {!isGestor && (
                      <label className="check-self">
                        <input type="checkbox" checked={rpt.selfDone || false}
                          onChange={e => setRpt(i, 'selfDone', e.target.checked)} />
                        Entreguei
                      </label>
                    )}
                    {isGestor && (
                      <label className="check-official">
                        <input type="checkbox" checked={rpt.done || false}
                          onChange={e => setRpt(i, 'done', e.target.checked)} />
                        Confirmar entrega
                      </label>
                    )}
                  </div>
                  {rpt.done && <span className="rpt-done-badge">✅ Entregue</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Penalidades */}
          {isGestor && (
            <div className="goal-section">
              <div className="goal-section-header">
                <span className="goal-cat-label penalidade">⚠️ Penalidades</span>
                <button className="btn-add-sm" onClick={() => setAddPen(true)}>+ Registrar</button>
              </div>
              {(cycle.pens || []).length === 0 && <p className="empty-msg">Nenhuma penalidade registrada.</p>}
              {(cycle.pens || []).map((p, i) => (
                <div key={i} className="pen-item">
                  <span className="pen-type">{p.type}</span>
                  <span className="pen-pts mono">{p.points} pts</span>
                  <span className="pen-just">{p.justificativa}</span>
                </div>
              ))}
            </div>
          )}

          {!isGestor && (cycle.pens || []).length > 0 && (
            <div className="goal-section">
              <div className="goal-section-header">
                <span className="goal-cat-label penalidade">⚠️ Penalidades</span>
              </div>
              {cycle.pens.map((p, i) => (
                <div key={i} className="pen-item">
                  <span className="pen-type">{p.type}</span>
                  <span className="pen-pts mono">{p.points} pts</span>
                  <span className="pen-just">{p.justificativa}</span>
                </div>
              ))}
            </div>
          )}

          {/* Notas privadas — só gestor */}
          {isGestor && (
            <div className="goal-section">
              <div className="goal-section-header">
                <span className="goal-cat-label notes">🔒 Notas Privadas (tête-à-tête)</span>
              </div>
              <textarea
                className="notes-area"
                placeholder="Percepções do acompanhamento semanal..."
                value={cycle.notes || ''}
                onChange={e => updateCycle({ notes: e.target.value })}
                rows={4}
              />
            </div>
          )}
        </>
      )}

      {/* Info modal */}
      {infoGoal && (
        <div className="modal-overlay" onClick={() => setInfoGoal(null)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setInfoGoal(null)}>✕</button>
            <h2 className="modal-title">{infoGoal.title}</h2>
            <p className="goal-desc-text">{infoGoal.desc || 'Sem descrição cadastrada.'}</p>
            {infoGoal.evidence && (
              <a href={infoGoal.evidence} target="_blank" rel="noreferrer" className="evidence-link">🔗 Ver evidência</a>
            )}
          </div>
        </div>
      )}

      {/* Penalty modal */}
      {addPen && (
        <div className="modal-overlay" onClick={() => setAddPen(false)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setAddPen(false)}>✕</button>
            <h2 className="modal-title">Registrar Penalidade</h2>
            <div className="form-group">
              <label>Tipo</label>
              <select value={penForm.type} onChange={e => {
                const pts = { 'Atraso Leve': -1, 'Falta não Justificada': -3, 'Advertência': -3, 'Não Entrega Crítica': -5 }
                setPenForm(f => ({ ...f, type: e.target.value, points: pts[e.target.value] || -1 }))
              }}>
                <option>Atraso Leve</option>
                <option>Falta não Justificada</option>
                <option>Advertência</option>
                <option>Não Entrega Crítica</option>
              </select>
            </div>
            <div className="form-group">
              <label>Pontos ({penForm.points})</label>
              <input type="number" value={penForm.points} onChange={e => setPenForm(f => ({ ...f, points: parseInt(e.target.value) || 0 }))} />
            </div>
            <div className="form-group">
              <label>Justificativa</label>
              <textarea value={penForm.justificativa} onChange={e => setPenForm(f => ({ ...f, justificativa: e.target.value }))} rows={3} placeholder="Descreva a ocorrência..." />
            </div>
            <button className="btn-primary" onClick={addPenalty}>Registrar</button>
          </div>
        </div>
      )}

      {/* Edit goal modal */}
      {editGoal && (
        <div className="modal-overlay" onClick={() => setEditGoal(null)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setEditGoal(null)}>✕</button>
            <h2 className="modal-title">Editar Meta</h2>
            <EditGoalForm goal={editGoal} onSave={(data) => saveGoalEdit(editGoal.cat, editGoal.idx, data)} />
          </div>
        </div>
      )}
    </div>
  )
}

function GoalCard({ goal, isGestor, onInfo, onStatusChange, onSelfToggle, onToggleLock, onEdit }) {
  const statusColors = { pending: '', partial: 'partial', done: 'done' }

  return (
    <div className={`goal-card${goal.locked ? ' locked' : ''} status-${goal.status}`}>
      <div className="goal-card-top">
        <div className="goal-title-row">
          {goal.locked && <span className="lock-icon">🔒</span>}
          <span className="goal-title">{goal.title}</span>
        </div>
        <div className="goal-actions">
          <button className="goal-btn" onClick={onInfo} title="Detalhes">ℹ</button>
          {isGestor && <button className="goal-btn" onClick={onEdit} title="Editar">✏️</button>}
          {isGestor && (
            <button className="goal-btn" onClick={onToggleLock} title={goal.locked ? 'Desbloquear' : 'Bloquear'}>
              {goal.locked ? '🔓' : '🔒'}
            </button>
          )}
        </div>
      </div>

      <div className="goal-card-bottom">
        {isGestor ? (
          <div className="status-btns">
            {['pending', 'partial', 'done'].map(s => (
              <button key={s} disabled={goal.locked}
                className={`status-btn ${s}${goal.status === s ? ' active' : ''}`}
                onClick={() => onStatusChange(s)}>
                {s === 'pending' ? 'Pendente' : s === 'partial' ? 'Parcial' : 'Concluída'}
              </button>
            ))}
          </div>
        ) : (
          <div className="self-check">
            {goal.locked
              ? <span className="locked-msg">🔒 Meta bloqueada</span>
              : (
                <label className="check-self">
                  <input type="checkbox" checked={goal.selfStatus || false} onChange={onSelfToggle} />
                  Marcar como feita (auto-check)
                </label>
              )
            }
            {goal.status === 'done' && <span className="official-done">✅ Confirmada pelo gestor</span>}
            {goal.status === 'partial' && <span className="official-partial">🔶 Parcial</span>}
          </div>
        )}
      </div>
    </div>
  )
}

function EditGoalForm({ goal, onSave }) {
  const [title, setTitle] = useState(goal.title)
  const [desc, setDesc] = useState(goal.desc || '')
  const [evidence, setEvidence] = useState(goal.evidence || '')

  return (
    <>
      <div className="form-group">
        <label>Título</label>
        <input value={title} onChange={e => setTitle(e.target.value)} />
      </div>
      <div className="form-group">
        <label>Descrição</label>
        <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={4} />
      </div>
      <div className="form-group">
        <label>Link de Evidência</label>
        <input value={evidence} onChange={e => setEvidence(e.target.value)} placeholder="https://..." />
      </div>
      <button className="btn-primary" onClick={() => onSave({ title, desc, evidence })}>Salvar</button>
    </>
  )
}
