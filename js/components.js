/**
 * Smart Spend — UI Components
 *
 * All rendering functions that build DOM strings or manage DOM state.
 * Each function is pure with respect to its arguments and reads from the
 * `store` singleton for computed values.
 */

/* ---------- Utilities ---------- */

function formatNaira (amount) {
  return '₦' + Number(amount).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatDate (isoString) {
  const d = new Date(isoString)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const month = months[d.getMonth()]
  const day = d.getDate()
  const hours = d.getHours()
  const minutes = d.getMinutes().toString().padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'
  const h12 = hours % 12 || 12
  return `${month} ${day}, ${h12}:${minutes} ${ampm}`
}

function pluralize (count) {
  return count === 1 ? 'item' : 'items'
}

function sanitise (str) {
  const div = document.createElement('div')
  div.textContent = str
  return div.innerHTML
}


/* ---------- Stats Row ---------- */

function renderStats (expenses) {
  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const count = expenses.length
  const highest = count === 0 ? 0 : Math.max(...expenses.map(e => e.amount))

  const totalEl = document.getElementById('statTotal')
  const countEl = document.getElementById('statCount')
  const highestEl = document.getElementById('statHighest')

  if (totalEl) totalEl.textContent = formatNaira(total)
  if (countEl) countEl.textContent = `${count} ${pluralize(count)}`
  if (highestEl) highestEl.textContent = formatNaira(highest)
}


/* ---------- Expense Badge ---------- */

function renderBadge (expenses) {
  const badge = document.getElementById('expenseBadge')
  if (badge) badge.textContent = expenses.length
}


/* ---------- Expense List ---------- */

function renderExpenseList (expenses) {
  const container = document.getElementById('expenseListContainer')
  if (!container) return

  if (expenses.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="file-text" class="w-6 h-6"></i>
        </div>
        <h3 class="text-lg font-bold text-[var(--text-primary)] mb-1">No expenses yet</h3>
        <p class="text-sm text-[var(--text-muted)] max-w-[260px]">Add your first expense here.</p>
      </div>
    `
    lucide.createIcons()
    return
  }

  const sorted = [...expenses].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )

  container.innerHTML = sorted.map(exp => `
    <div class="expense-item group" data-id="${exp.id}">
      <div class="flex-1 min-w-0">
        <p class="text-sm font-semibold text-[var(--text-primary)] truncate">${sanitise(exp.name)}</p>
        <p class="text-xs text-[var(--text-muted)] mt-0.5">${formatDate(exp.createdAt)}</p>
      </div>
      <span class="text-sm font-bold text-[var(--text-primary)] whitespace-nowrap">${formatNaira(exp.amount)}</span>
      <button class="icon-btn delete-btn" data-id="${exp.id}" aria-label="Delete expense">
        <i data-lucide="trash-2" class="w-[18px] h-[18px]"></i>
      </button>
    </div>
  `).join('')

  lucide.createIcons()
}


/* ---------- Full UI Re-render ---------- */

function renderAll (expenses) {
  renderStats(expenses)
  renderBadge(expenses)
  renderExpenseList(expenses)
}


/* ---------- Toast ---------- */

function showToast (message, type) {
  const container = document.getElementById('toastContainer')
  if (!container) return

  const toast = document.createElement('div')
  toast.className = `toast toast-${type === 'error' ? 'error' : 'success'}`

  const iconName = type === 'error' ? 'circle-x' : 'circle-check'
  toast.innerHTML = `
    <i data-lucide="${iconName}" class="w-[18px] h-[18px] shrink-0 ${type === 'error' ? 'text-red-400' : 'text-green-400'}"></i>
    <span>${sanitise(message)}</span>
  `

  container.appendChild(toast)
  lucide.createIcons()

  requestAnimationFrame(() => {
    setTimeout(() => {
      toast.classList.add('toast-exit')
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast)
      }, 300)
    }, 2800)
  })
}
