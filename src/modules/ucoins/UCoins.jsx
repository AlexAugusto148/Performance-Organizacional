import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, getDoc, updateDoc, getDocs } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import './UCoins.css'

function calcScore(cycle) {
  if (!cycle) return 0
  let score = 0
  const goals = cycle.goals || {}
  ;(goals.bronze || []).forEach(g => { if (g.status === 'done') score += 5; else if (g.status === 'partial') score += 2 })
  ;(goals.prata  || []).forEach(g => { if (g.status === 'done') score += 10; else if (g.status === 'partial') score += 5 })
  ;(goals.ouro   || []).forEach(g => { if (g.status === 'done') score += 25; else if (g.status === 'partial') score += 12 })
  ;(cycle.rpts   || []).forEach((r, i) => { if (r.done) score += i === 3 ? 10 : 5 })
  ;(cycle.pens   || []).forEach(p => { score += p.points })
  return Math.max(0, score)
}

export default function UCoins() {
  const { session } = useAuth()
  const isGestor = session?.role === 'gestor'
  const [collabs, setCollabs] = useState([])
  const [selectedCollab, setSelectedCollab] = useState(null)
  const [currentMonth, setCurrentMonth] = useState('')
  const [adjustForm, setAdjustForm] = useState({ amount: 0, reason: '' })
  const [showAdjust, setShowAdjust] = useState(false)
  const [showEncerrar, setShowEncerrar] = useState(false)
  const [encerrarPreview, setEncerrarPreview] = useState([])

  useEffect(() => {
    getDoc(doc(db, 'settings', 'main')).then(s => setCurrentMonth(s.data()?.currentMonth || ''))
    const unsub = onSnapshot(collection(db, 'collaborators'), s =>
      setCollabs(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active)))
    return unsub
  }, [])

  useEffect(() => {
    if (!isGestor && collabs.length) {
      const me = collabs.find(c => c.id === session.collabId)
      setSelectedCollab(me || null)
    }
  }, [collabs])

  const handleAdjust = async () => {
    if (!selectedCollab || !adjustForm.reason.trim()) return
    const newCoins = (selectedCollab.coins || 0) + Number(adjustForm.amount)
    const entry = {
      date: new Date().toISOString(),
      amount: Number(adjustForm.amount),
      reason: adjustForm.reason,
      type: 'manual',
    }
    await updateDoc(doc(db, 'collaborators', selectedCollab.id), {
      coins: newCoins,
      coinsLog: [...(selectedCollab.coinsLog || []), entry],
    })
    setShowAdjust(false)
    setAdjustForm({ amount: 0, reason: '' })
  }

  const prepareEncerrar = async () => {
    const cyclesSnap = await getDocs(collection(db, 'cycles'))
    const cyclesMap = {}
    cyclesSnap.docs.forEach(d => { cyclesMap[d.id] = d.data() })

    const preview = collabs.map(c => ({
      ...c,
      earned: calcScore(cyclesMap[`${c.id}_${currentMonth}`]),
    }))
    setEncerrarPreview(preview)
    setShowEncerrar(true)
  }

  const confirmEncerrar = async () => {
    for (const c of encerrarPreview) {
      const entry = {
        date: new Date().toISOString(),
        amount: c.earned,
        reason: `Ciclo ${currentMonth}`,
        type: 'ciclo',
      }
      await updateDoc(doc(db, 'collaborators', c.id), {
        coins: (c.coins || 0) + c.earned,
        coinsLog: [...(c.coinsLog || []), entry],
      })
    }
    setShowEncerrar(false)
  }

  const displayCollab = isGestor ? selectedCollab : (collabs.find(c => c.id === session.collabId) || null)

  return (
    <div className="ucoins fade-in">
      {isGestor && (
        <div className="ucoins-toolbar">
          <select value={selectedCollab?.id || ''} onChange={e => setSelectedCollab(collabs.find(c => c.id === e.target.value) || null)}>
            <option value="">Selecione um colaborador...</option>
            {collabs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="btn-encerrar" onClick={prepareEncerrar}>🏁 Encerrar Ciclo</button>
        </div>
      )}

      {displayCollab && (
        <>
          <div className="coins-hero">
            <div className="coins-icon-big">🪙</div>
            <div>
              <div className="coins-owner">{displayCollab.name}</div>
              <div className="coins-total mono">{displayCollab.coins || 0} <span className="coins-unit">U Coins</span></div>
            </div>
            {isGestor && (
              <button className="btn-adjust" onClick={() => setShowAdjust(true)}>± Ajustar</button>
            )}
          </div>

          <div className="coins-history">
            <h3 className="history-title">Histórico de Transações</h3>
            {(displayCollab.coinsLog || []).length === 0 && (
              <p className="empty-msg">Nenhuma transação ainda.</p>
            )}
            {[...(displayCollab.coinsLog || [])].reverse().map((entry, i) => (
              <div key={i} className="history-item">
                <div className="history-left">
                  <span className="history-type">{entry.type === 'ciclo' ? '📅' : '✏️'}</span>
                  <div>
                    <div className="history-reason">{entry.reason}</div>
                    <div className="history-date">{new Date(entry.date).toLocaleDateString('pt-BR')}</div>
                  </div>
                </div>
                <span className={`history-amount mono ${entry.amount >= 0 ? 'positive' : 'negative'}`}>
                  {entry.amount >= 0 ? '+' : ''}{entry.amount}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {!displayCollab && !isGestor && <p className="empty-state">Carregando carteira...</p>}

      {/* Adjust modal */}
      {showAdjust && (
        <div className="modal-overlay" onClick={() => setShowAdjust(false)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowAdjust(false)}>✕</button>
            <h2 className="modal-title">Ajuste Manual de U Coins</h2>
            <p className="modal-sub">Saldo atual: <strong className="mono">{displayCollab?.coins || 0}</strong></p>
            <div className="form-group">
              <label>Quantidade (use negativo para remover)</label>
              <input type="number" value={adjustForm.amount}
                onChange={e => setAdjustForm(f => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Justificativa</label>
              <textarea value={adjustForm.reason}
                onChange={e => setAdjustForm(f => ({ ...f, reason: e.target.value }))}
                rows={3} placeholder="Motivo do ajuste..." />
            </div>
            <button className="btn-primary" onClick={handleAdjust}>Confirmar Ajuste</button>
          </div>
        </div>
      )}

      {/* Encerrar ciclo modal */}
      {showEncerrar && (
        <div className="modal-overlay" onClick={() => setShowEncerrar(false)}>
          <div className="modal fade-in encerrar-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowEncerrar(false)}>✕</button>
            <h2 className="modal-title">🏁 Encerrar Ciclo {currentMonth}</h2>
            <p className="modal-sub">Os pontos abaixo serão convertidos em U Coins para cada colaborador:</p>
            <div className="encerrar-list">
              {encerrarPreview.map(c => (
                <div key={c.id} className="encerrar-item">
                  <span className="enc-name">{c.name}</span>
                  <span className="enc-earned mono">+{c.earned} 🪙</span>
                </div>
              ))}
            </div>
            <button className="btn-primary btn-confirm" onClick={confirmEncerrar}>
              ✅ Confirmar e Encerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
