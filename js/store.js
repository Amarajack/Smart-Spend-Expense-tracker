const STORAGE_KEY = 'smartspend-items'
const BUDGET_KEY = 'smartspend-budget'

const CATEGORIES = [
  { id: 'food',       label: 'Food & Dining',     color: '#EF4444', lightBg: '#FEE2E2', darkBg: '#7F1D1D' },
  { id: 'transport',  label: 'Transportation',     color: '#F59E0B', lightBg: '#FEF3C7', darkBg: '#78350F' },
  { id: 'utilities',  label: 'Utilities',          color: '#3B82F6', lightBg: '#DBEAFE', darkBg: '#1E3A5F' },
  { id: 'entertainment', label: 'Entertainment',   color: '#8B5CF6', lightBg: '#EDE9FE', darkBg: '#4C1D95' },
  { id: 'shopping',   label: 'Shopping',           color: '#EC4899', lightBg: '#FCE7F3', darkBg: '#783550' },
  { id: 'health',     label: 'Health',             color: '#10B981', lightBg: '#D1FAE5', darkBg: '#064E3B' },
  { id: 'education',  label: 'Education',          color: '#14B8A6', lightBg: '#CCFBF1', darkBg: '#115E59' },
  { id: 'other',      label: 'Other',              color: '#6B7280', lightBg: '#F3F4F6', darkBg: '#374151' },
]

function getCategory (id) {
  return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1]
}

class Store {
  constructor () {
    this._listeners = new Set()
    this._expenses = this._hydrate()
    if (this._expenses.length === 0) this._seed()
  }

  _seed () {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    this._expenses.push({
      id: crypto.randomUUID(),
      name: 'Rent',
      amount: 250902,
      category: 'utilities',
      date: `${year}-${month}-01`,
      createdAt: new Date().toISOString(),
    })
    this._persist()
  }

  subscribe (fn) {
    this._listeners.add(fn)
    return () => this._listeners.delete(fn)
  }

  _notify () {
    for (const fn of this._listeners) {
      try { fn(this._expenses) } catch (e) { console.error('Store listener error:', e) }
    }
  }

  _hydrate () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter(
        item =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.amount === 'number' &&
          typeof item.createdAt === 'string'
      ).map(item => ({
        ...item,
        category: item.category || 'other',
        date: item.date || item.createdAt.slice(0, 10),
      }))
    } catch {
      return []
    }
  }

  _persist () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._expenses))
    } catch (e) {
      console.warn('Failed to persist expenses:', e)
    }
  }

  getAll () {
    return [...this._expenses]
  }

  getById (id) {
    return this._expenses.find(e => e.id === id) || null
  }

  addExpense ({ name, amount, category, date }) {
    const expense = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      name: name.trim(),
      amount: Math.round(amount * 100) / 100,
      category: category || 'other',
      date: date || new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    }
    this._expenses.push(expense)
    this._persist()
    this._notify()
    return expense
  }

  updateExpense (id, updates) {
    const idx = this._expenses.findIndex(e => e.id === id)
    if (idx === -1) return false
    this._expenses[idx] = { ...this._expenses[idx], ...updates }
    this._persist()
    this._notify()
    return true
  }

  deleteExpense (id) {
    const idx = this._expenses.findIndex(e => e.id === id)
    if (idx === -1) return false
    this._expenses.splice(idx, 1)
    this._persist()
    this._notify()
    return true
  }

  setBudget (amount) {
    try { localStorage.setItem(BUDGET_KEY, JSON.stringify(amount)) } catch (e) { console.warn('Failed to persist budget:', e) }
    this._notify()
  }

  getBudget () {
    try {
      const raw = localStorage.getItem(BUDGET_KEY)
      return raw ? JSON.parse(raw) : 0
    } catch { return 0 }
  }

  get total () {
    return this._expenses.reduce((sum, e) => sum + e.amount, 0)
  }

  get count () {
    return this._expenses.length
  }

  get highest () {
    if (this._expenses.length === 0) return 0
    return Math.max(...this._expenses.map(e => e.amount))
  }

  get balance () {
    const budget = this.getBudget()
    if (!budget) return 0
    return budget - this.total
  }

  getCategoryTotals () {
    const totals = {}
    for (const cat of CATEGORIES) totals[cat.id] = 0
    for (const exp of this._expenses) {
      const cat = exp.category || 'other'
      totals[cat] = (totals[cat] || 0) + exp.amount
    }
    return totals
  }

  getDailyTotals (days) {
    if (days === undefined) days = 7
    const result = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().slice(0, 10)
      const total = this._expenses
        .filter(e => (e.date || e.createdAt.slice(0, 10)) === dateStr)
        .reduce((s, e) => s + e.amount, 0)
      result.push({ date: dateStr, total })
    }
    return result
  }

  getMonthlyTotals (months) {
    if (months === undefined) months = 6
    const result = []
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      d.setDate(1)
      const monthStr = d.toISOString().slice(0, 7)
      const total = this._expenses
        .filter(e => (e.date || e.createdAt.slice(0, 10)).startsWith(monthStr))
        .reduce((s, e) => s + e.amount, 0)
      result.push({ month: monthStr, total })
    }
    return result
  }
}

const store = new Store()
