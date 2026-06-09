import { useEffect, useState } from 'react'
import { collection, getDocs, doc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAuth } from '../../context/AuthContext'
import { Navigate } from 'react-router-dom'
import './Ranking.css'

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

function getClassification(score, allScores) {
  const sorted = [...allScores].sort((a, b) => b - a)
  const rank = sorted.indexOf(score)
  const pct = rank / sorted.length
  if (pct < 0.10) return { label: 'Elite', cls: 'elite' }
  if (pct < 0.25) return { label: 'Alta Performance', cls: 'alta' }
  if (pct < 0.50) return { label: 'Engajado', cls: 'engajado' }
  return { label: 'Em Desenvolvimento', cls: 'desenvolvimento' }
}

export default function Ranking() {
  const { session } = useAuth()
  if (session?.role !== 'gestor') return <Navigate to="/dashboard" replace />

  const [ranked, setRanked] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const settingsSnap = await getDoc(doc(db, 'settings', 'main'))
      const currentMonth = settingsSnap.data()?.currentMonth || ''
      const collabsSnap = await getDocs(collection(db, 'collaborators'))
      const collabs = collabsSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.active)
      const cyclesSnap = await getDocs(collection(db, 'cycles'))
      const cyclesMap = {}
      cyclesSnap.docs.forEach(d => { cyclesMap[d.id] = d.data() })

      const scores = collabs.map(c => ({
        ...c,
        score: calcScore(cyclesMap[`${c.id}_${currentMonth}`]),
      }))
      const allScores = scores.map(s => s.score)
      const withClass = scores.map(s => ({ ...s, cls: getClassification(s.score, allScores) }))
      setRanked(withClass.sort((a, b) => b.score - a.score))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="page-loading">Carregando ranking...</div>

  return (
    <div className="ranking fade-in">
      <div className="ranking-list">
        {ranked.map((c, i) => (
          <div key={c.id} className={`rank-item pos-${i < 3 ? i + 1 : 'other'}`}>
            <div className="rank-pos mono">
              {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
            </div>
            <div className="rank-avatar">{c.name.charAt(0)}</div>
            <div className="rank-info">
              <div className="rank-name">{c.name}</div>
              <div className="rank-dept">{c.dept}</div>
            </div>
            <div className="rank-bar-wrap">
              <div className="rank-bar" style={{ width: `${Math.min(c.score, 100)}%` }} />
            </div>
            <div className="rank-score mono">{c.score} pts</div>
            <span className={`badge badge-${c.cls.cls}`}>{c.cls.label}</span>
            <div className="rank-coins mono">🪙 {c.coins || 0}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
