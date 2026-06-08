/**
 * Smart Spend — Client State Store
 *
 * Architecture:
 *   - Single `Store` class holds the canonical expenses array.
 *   - On every mutation (add / delete) the store persists to localStorage
 *     under the key `smartspend-items` and emits a `"change"` event so that
 *     all subscribed UI components re-render.
 *   - The store is a singleton; all modules import the same instance.
 */

const STORAGE_KEY = 'smartspend-items'

class Store {
  constructor () {
    this._listeners = new Set()
    this._expenses = this._hydrate()
  }

  /* ---------- Subscriptions ---------- */

  subscribe (fn) {
    this._listeners.add(fn)
    return () => this._listeners.delete(fn)
  }

  _notify () {
    for (const fn of this._listeners) {
      try { fn(this._expenses) } catch (e) { console.error('Store listener error:', e) }
    }
  }

  /* ---------- Hydration / Persistence ---------- */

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
      )
    } catch {
      return []
    }
  }

  _persist () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._expenses))
    } catch (e) {
      console.warn('Failed to persist expenses to localStorage:', e)
    }
  }

  /* ---------- Read ---------- */

  getAll () {
    return [...this._expenses]
  }

  getById (id) {
    return this._expenses.find(e => e.id === id) || null
  }

  /* ---------- Write ---------- */

  addExpense ({ name, amount }) {
    const expense = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      name: name.trim(),
      amount: Math.round(amount * 100) / 100,
      createdAt: new Date().toISOString(),
    }
    this._expenses.push(expense)
    this._persist()
    this._notify()
    return expense
  }

  deleteExpense (id) {
    const idx = this._expenses.findIndex(e => e.id === id)
    if (idx === -1) return false
    this._expenses.splice(idx, 1)
    this._persist()
    this._notify()
    return true
  }

  /* ---------- Computed ---------- */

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
}

/* Singleton instance */
const store = new Store()
