import { useEffect, useState } from 'react'
import { collection, getDocs, doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import './Dashboard.css'

function getClassification(score, allScores) {
  const sorted = [...allScores].sort((a, b) => b - a)
  const rank = sorted.indexOf(score)
  const pct = rank / sorted.length
  if (pct < 0.10) return { label: 'Elite', cls: 'elite' }
  if (pct < 0.25) return { label: 'Alta Performance', cls: 'alta' }
  if (pct < 0.50) return { label: 'Engajado', cls: 'engajado' }
  return { label: 'Em Desenvolvimento', cls: 'desenvolvimento' }
}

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

export default function Dashboard() {
  const { session } = useAuth()
  const [data, setData] = useState(null)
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

      setData({ collabs, scores, currentMonth, cyclesMap })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="page-loading">Carregando...</div>

  const { collabs, scores, currentMonth } = data
  const allScores = scores.map(s => s.score)
  const avg = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0

  const classified = scores.map(s => ({ ...s, cls: getClassification(s.score, allScores) }))
  const top5 = [...classified].sort((a, b) => b.score - a.score).slice(0, 5)

  const clsDist = {
    elite: classified.filter(c => c.cls.cls === 'elite').length,
    alta: classified.filter(c => c.cls.cls === 'alta').length,
    engajado: classified.filter(c => c.cls.cls === 'engajado').length,
    desenvolvimento: classified.filter(c => c.cls.cls === 'desenvolvimento').length,
  }

  if (session.role === 'gestor') {
    return (
      <div className="dashboard fade-in">
        <div className="dash-stats">
          <div className="stat-card">
            <div className="stat-value mono">{collabs.length}</div>
            <div className="stat-label">Colaboradores Ativos</div>
          </div>
          <div className="stat-card">
            <div className="stat-value mono">{avg}</div>
            <div className="stat-label">Média do Ciclo</div>
          </div>
          <div className="stat-card">
            <div className="stat-value mono">{currentMonth}</div>
            <div className="stat-label">Ciclo Atual</div>
          </div>
        </div>

        <div className="dash-row">
          <div className="dash-card">
            <h3 className="card-title">Distribuição por Classificação</h3>
            <div className="cls-grid">
              {[
                { key: 'elite', label: '🟣 Elite', count: clsDist.elite },
                { key: 'alta', label: '🔵 Alta Performance', count: clsDist.alta },
                { key: 'engajado', label: '🟢 Engajado', count: clsDist.engajado },
                { key: 'desenvolvimento', label: '⚪ Em Desenvolvimento', count: clsDist.desenvolvimento },
              ].map(item => (
                <div key={item.key} className={`cls-item cls-${item.key}`}>
                  <div className="cls-count mono">{item.count}</div>
                  <div className="cls-label">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="dash-card">
            <h3 className="card-title">🏆 Top 5 do Mês</h3>
            <div className="top-list">
              {top5.map((c, i) => (
                <div key={c.id} className="top-item">
                  <span className="top-pos mono">#{i + 1}</span>
                  <span className="top-name">{c.name}</span>
                  <span className={`badge badge-${c.cls.cls}`}>{c.cls.label}</span>
                  <span className="top-score mono">{c.score} pts</span>
                </div>
              ))}
              {top5.length === 0 && <p className="empty-msg">Nenhum dado ainda.</p>}
            </div>
          </div>
        </div>

        <div className="dash-card">
          <h3 className="card-title">Desempenho por Departamento</h3>
          <DeptPerformance collabs={classified} />
        </div>
      </div>
    )
  }

  // Colaborador view
  const myData = scores.find(s => s.id === session.collabId)
  const myScore = myData?.score || 0
  const myClass = getClassification(myScore, allScores)
  const cycle = data.cyclesMap[`${session.collabId}_${currentMonth}`]

  const breakdown = {
    bronze: 0, prata: 0, ouro: 0, relatorios: 0, penalidades: 0,
  }
  if (cycle) {
    ;(cycle.goals?.bronze || []).forEach(g => { if (g.status === 'done') breakdown.bronze += 5; else if (g.status === 'partial') breakdown.bronze += 2 })
    ;(cycle.goals?.prata  || []).forEach(g => { if (g.status === 'done') breakdown.prata += 10; else if (g.status === 'partial') breakdown.prata += 5 })
    ;(cycle.goals?.ouro   || []).forEach(g => { if (g.status === 'done') breakdown.ouro += 25; else if (g.status === 'partial') breakdown.ouro += 12 })
    ;(cycle.rpts          || []).forEach((r, i) => { if (r.done) breakdown.relatorios += i === 3 ? 10 : 5 })
    ;(cycle.pens          || []).forEach(p => { breakdown.penalidades += p.points })
  }

  return (
    <div className="dashboard fade-in">
      <div className="collab-hero">
        <div>
          <div className="collab-name">{session.name}</div>
          <div className="collab-dept">{myData?.role} · {myData?.dept}</div>
        </div>
        <span className={`badge badge-${myClass.cls}`} style={{ fontSize: '0.9rem', padding: '6px 16px' }}>
          {myClass.label}
        </span>
      </div>

      <div className="collab-score-bar">
        <div className="score-header">
          <span className="score-label">Pontuação do mês</span>
          <span className="score-value mono">{myScore} / 100 pts</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${Math.min(myScore, 100)}%` }} />
        </div>
      </div>

      <div className="breakdown-grid">
        {[
          { label: '🥉 Bronze',     value: breakdown.bronze,      max: 25, cls: 'bronze' },
          { label: '🥈 Prata',      value: breakdown.prata,       max: 30, cls: 'prata' },
          { label: '🥇 Ouro',       value: breakdown.ouro,        max: 25, cls: 'ouro' },
          { label: '📊 Relatórios', value: breakdown.relatorios,  max: 25, cls: 'relatorio' },
          { label: '⚠️ Penalidades',value: breakdown.penalidades, max: 0,  cls: 'penalidade' },
        ].map(item => (
          <div key={item.label} className={`breakdown-card bk-${item.cls}`}>
            <div className="bk-label">{item.label}</div>
            <div className="bk-value mono">{item.value > 0 ? `+${item.value}` : item.value} pts</div>
          </div>
        ))}
      </div>

      <div className="collab-coins">
        <span className="coin-icon">🪙</span>
        <div>
          <div className="coins-label">U Coins acumuladas</div>
          <div className="coins-value mono">{myData?.coins || 0}</div>
        </div>
      </div>
    </div>
  )
}

function DeptPerformance({ collabs }) {
  const depts = {}
  collabs.forEach(c => {
    if (!depts[c.dept]) depts[c.dept] = []
    depts[c.dept].push(c.score)
  })

  return (
    <div className="dept-perf">
      {Object.entries(depts).map(([dept, scores]) => {
        const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        return (
          <div key={dept} className="dept-row">
            <span className="dept-name">{dept}</span>
            <div className="dept-bar-wrap">
              <div className="dept-bar" style={{ width: `${avg}%` }} />
            </div>
            <span className="dept-avg mono">{avg} pts</span>
          </div>
        )
      })}
    </div>
  )
}
