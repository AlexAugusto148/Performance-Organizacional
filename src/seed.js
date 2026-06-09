import { doc, setDoc, getDoc } from 'firebase/firestore'
import { db } from './firebase'

const COLLABORATORS = [
  { id: 'c1',  name: 'Alex Augusto P. de Castro', role: 'Performance Organizacional',    dept: 'Administrativo',          password: 'alex1',        active: true, coins: 0, coinsLog: [] },
  { id: 'c2',  name: 'Vanessa Lau',               role: 'Assistente Admin. de Marketing', dept: 'Marketing',               password: 'vanessa2',     active: true, coins: 0, coinsLog: [] },
  { id: 'c3',  name: 'Lucas Farias',              role: 'Designer',                       dept: 'Marketing',               password: 'lucas3',       active: true, coins: 0, coinsLog: [] },
  { id: 'c4',  name: 'Ana Clara Martins',         role: 'Design Gráfico',                 dept: 'Marketing',               password: 'anaclara4',    active: true, coins: 0, coinsLog: [] },
  { id: 'c5',  name: 'Leonardo Salles',           role: 'Social Media · Estagiário',      dept: 'Marketing',               password: 'leonardo5',    active: true, coins: 0, coinsLog: [] },
  { id: 'c6',  name: 'Rebeca Araújo',             role: 'Social Media · Estagiária',      dept: 'Marketing',               password: 'rebeca6',      active: true, coins: 0, coinsLog: [] },
  { id: 'c7',  name: 'Eduardo Martins',           role: 'Gestor de Estoque',              dept: 'Operação e Logística',    password: 'eduardo7',     active: true, coins: 0, coinsLog: [] },
  { id: 'c8',  name: 'Mariane Da Silva',          role: 'Assistente de Compras',          dept: 'Compras e Orçamento',     password: 'mariane8',     active: true, coins: 0, coinsLog: [] },
  { id: 'c9',  name: 'Itallo Henrique',           role: 'Auxiliar de Produção',           dept: 'Operação e Logística',    password: 'itallo9',      active: true, coins: 0, coinsLog: [] },
  { id: 'c10', name: 'Matheus Santos',            role: 'Advogado Corporativo',           dept: 'Jurídico',                password: 'matheus10',    active: true, coins: 0, coinsLog: [] },
  { id: 'c11', name: 'Robert Melo',               role: 'Estagiário de Infraestrutura',  dept: 'TI',                      password: 'robert11',     active: true, coins: 0, coinsLog: [] },
  { id: 'c12', name: 'Leonardo Ataids',           role: 'Estagiário de Infraestrutura',  dept: 'TI',                      password: 'leonardoa12',  active: true, coins: 0, coinsLog: [] },
  { id: 'c13', name: 'Isadora Colatino',          role: 'Assistente do E-commerce',      dept: 'Comercial / E-commerce',  password: 'isadora13',    active: true, coins: 0, coinsLog: [] },
]

const DEPARTMENTS = [
  { id: 'd1', name: 'Administrativo',         emoji: '🏢', responsible: '', gerente: '', description: '', subs: [] },
  { id: 'd2', name: 'Marketing',              emoji: '📣', responsible: '', gerente: '', description: '', subs: [] },
  { id: 'd3', name: 'Operação e Logística',   emoji: '🚚', responsible: '', gerente: '', description: '', subs: [] },
  { id: 'd4', name: 'Compras e Orçamento',    emoji: '🛒', responsible: '', gerente: '', description: '', subs: [] },
  { id: 'd5', name: 'Jurídico',               emoji: '⚖️', responsible: '', gerente: '', description: '', subs: [] },
  { id: 'd6', name: 'TI',                     emoji: '💻', responsible: '', gerente: '', description: '', subs: [] },
  { id: 'd7', name: 'Comercial / E-commerce', emoji: '🛍️', responsible: '', gerente: '', description: '', subs: [] },
]

const PARTNERS = [
  { id: 'p1', name: 'Gabriel Almeida', assignedDepts: [] },
  { id: 'p2', name: 'Rafael Almeida',  assignedDepts: [] },
  { id: 'p3', name: 'Sara Almeida',    assignedDepts: [] },
]

export async function runSeedIfNeeded() {
  const settingsRef = doc(db, 'settings', 'main')
  const settingsSnap = await getDoc(settingsRef)

  if (settingsSnap.exists()) return // seed já foi executado

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  await setDoc(settingsRef, {
    gestorPassword: 'gestor2025',
    currentMonth,
  })

  for (const c of COLLABORATORS) {
    await setDoc(doc(db, 'collaborators', c.id), c)
  }

  for (const d of DEPARTMENTS) {
    await setDoc(doc(db, 'departments', d.id), d)
  }

  for (const p of PARTNERS) {
    await setDoc(doc(db, 'partners', p.id), p)
  }

  console.log('Seed inicial executado com sucesso.')
}
