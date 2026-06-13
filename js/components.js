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

function formatDateShort (dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function pluralize (count) {
  return count === 1 ? 'item' : 'items'
}

function sanitise (str) {
  const div = document.createElement('div')
  div.textContent = str
  return div.innerHTML
}

function isDarkMode () {
  return document.documentElement.classList.contains('dark')
}

function catBg (cat) {
  return isDarkMode() ? cat.darkBg : cat.lightBg
}

function getCategoryIcon (catId) {
  const map = {
    food: 'utensils',
    transport: 'car',
    utilities: 'zap',
    entertainment: 'gamepad-2',
    shopping: 'shopping-bag',
    health: 'heart',
    education: 'book',
    other: 'more-horizontal',
  }
  return map[catId] || 'more-horizontal'
}

function renderStats (expenses) {
  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const count = expenses.length
  const highest = count === 0 ? 0 : Math.max(...expenses.map(e => e.amount))
  const budget = store.getBudget()
  const balance = budget ? budget - total : 0

  const totalEl = document.getElementById('statTotal')
  const countEl = document.getElementById('statCount')
  const highestEl = document.getElementById('statHighest')
  const balanceEl = document.getElementById('statBalance')
  const budgetEl = document.getElementById('statBudget')

  if (totalEl) totalEl.textContent = formatNaira(total)
  if (countEl) countEl.textContent = `${count} ${pluralize(count)}`
  if (highestEl) highestEl.textContent = formatNaira(highest)
  if (balanceEl) {
    balanceEl.textContent = budget ? formatNaira(balance) : '\u2014'
    balanceEl.className = 'text-xl font-bold truncate ' + (balance < 0 ? 'text-red-500' : 'text-white')
  }
  if (budgetEl) {
    if (budget) {
      budgetEl.innerHTML = 'Budget: ' + formatNaira(budget) + ' <button id="editBudgetBtn" class="text-white/70 hover:text-white ml-1 inline-flex align-middle" aria-label="Edit budget"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>'
    } else {
      budgetEl.innerHTML = '<button id="setBudgetBtn" class="text-xs text-white/70 hover:text-white font-medium">Set Budget</button>'
    }
  }
}

function renderBadge (expenses) {
  const badge = document.getElementById('expenseBadge')
  if (badge) badge.textContent = expenses.length
}

function renderCategoryBreakdown (expenses) {
  const container = document.getElementById('categoryBreakdown')
  if (!container) return

  const totals = {}
  for (const exp of expenses) {
    const cat = exp.category || 'other'
    totals[cat] = (totals[cat] || 0) + exp.amount
  }

  const totalAmount = Object.values(totals).reduce((s, v) => s + v, 0)
  if (totalAmount === 0) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i data-lucide="pie-chart" class="w-6 h-6"></i></div><h3 class="text-lg font-bold text-[var(--text-primary)] mb-1">No data yet</h3><p class="text-sm text-[var(--text-muted)]">Add expenses to see category breakdown.</p></div>'
    lucide.createIcons()
    return
  }

  const sorted = CATEGORIES.filter(c => totals[c.id] > 0).sort((a, b) => totals[b.id] - totals[a.id])

  container.innerHTML = '<div class="space-y-3">' + sorted.map(cat => {
    const pct = (totals[cat.id] / totalAmount * 100).toFixed(1)
    return '<div class="category-item">'
      + '<div class="flex items-center justify-between mb-1.5">'
      + '<div class="flex items-center gap-2">'
      + '<span class="w-3 h-3 rounded-full shrink-0" style="background:' + cat.color + '"></span>'
      + '<span class="text-sm font-medium text-[var(--text-primary)]">' + sanitise(cat.label) + '</span>'
      + '</div>'
      + '<span class="text-sm font-semibold text-[var(--text-primary)]">' + formatNaira(totals[cat.id]) + '</span>'
      + '</div>'
      + '<div class="category-bar-track"><div class="category-bar-fill" style="width:' + pct + '%;background:' + cat.color + '"></div></div>'
      + '<span class="text-xs text-[var(--text-muted)] mt-0.5 block text-right">' + pct + '%</span>'
      + '</div>'
  }).join('') + '</div>'

  lucide.createIcons()
}

function renderRecentTransactions (expenses) {
  const container = document.getElementById('recentTransactions')
  if (!container) return

  if (expenses.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i data-lucide="clock" class="w-6 h-6"></i></div><h3 class="text-lg font-bold text-[var(--text-primary)] mb-1">No transactions</h3><p class="text-sm text-[var(--text-muted)]">Your recent activity will appear here.</p></div>'
    lucide.createIcons()
    return
  }

  const recent = [...expenses].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)

  container.innerHTML = '<div class="divide-y divide-[var(--border-color)]">' + recent.map(exp => {
    const cat = getCategory(exp.category || 'other')
    return '<div class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">'
      + '<div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style="background:' + catBg(cat) + ';color:' + cat.color + '">'
      + '<i data-lucide="' + getCategoryIcon(cat.id) + '" class="w-4 h-4"></i>'
      + '</div>'
      + '<div class="flex-1 min-w-0">'
      + '<p class="text-sm font-semibold text-[var(--text-primary)] truncate">' + sanitise(exp.name) + '</p>'
      + '<p class="text-xs text-[var(--text-muted)]">' + cat.label + ' \u00b7 ' + formatDate(exp.createdAt) + '</p>'
      + '</div>'
      + '<span class="text-sm font-bold text-[var(--text-primary)] whitespace-nowrap">' + formatNaira(exp.amount) + '</span>'
      + '</div>'
  }).join('') + '</div>'

  lucide.createIcons()
}

function renderExpenseList (expenses) {
  const container = document.getElementById('expenseListContainer')
  if (!container) return

  if (expenses.length === 0) {
    container.innerHTML = '<div class="empty-state">'
      + '<div class="empty-state-icon"><i data-lucide="file-text" class="w-6 h-6"></i></div>'
      + '<h3 class="text-lg font-bold text-[var(--text-primary)] mb-1">No expenses yet</h3>'
      + '<p class="text-sm text-[var(--text-muted)] max-w-[260px]">Tap the + button to add your first expense.</p>'
      + '</div>'
    lucide.createIcons()
    return
  }

  const sorted = [...expenses].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  container.innerHTML = sorted.map(exp => {
    const cat = getCategory(exp.category || 'other')
    return '<div class="expense-item group" data-id="' + exp.id + '">'
      + '<div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style="background:' + catBg(cat) + ';color:' + cat.color + '">'
      + '<i data-lucide="' + getCategoryIcon(cat.id) + '" class="w-4 h-4"></i>'
      + '</div>'
      + '<div class="flex-1 min-w-0">'
      + '<p class="text-sm font-semibold text-[var(--text-primary)] truncate">' + sanitise(exp.name) + '</p>'
      + '<p class="text-xs text-[var(--text-muted)] mt-0.5">' + cat.label + ' \u00b7 ' + formatDateShort(exp.date) + '</p>'
      + '</div>'
      + '<span class="text-sm font-bold text-[var(--text-primary)] whitespace-nowrap">' + formatNaira(exp.amount) + '</span>'
      + '<button class="icon-btn edit-btn" data-id="' + exp.id + '" aria-label="Edit expense">'
      + '<i data-lucide="pencil" class="w-[18px] h-[18px]"></i>'
      + '</button>'
      + '<button class="icon-btn delete-btn" data-id="' + exp.id + '" aria-label="Delete expense">'
      + '<i data-lucide="trash-2" class="w-[18px] h-[18px]"></i>'
      + '</button>'
      + '</div>'
  }).join('')

  lucide.createIcons()
}

function renderAll (expenses) {
  renderStats(expenses)
  renderBadge(expenses)
  renderExpenseList(expenses)
  renderRecentTransactions(expenses)
  renderCategoryBreakdown(expenses)
}

function showToast (message, type) {
  const container = document.getElementById('toastContainer')
  if (!container) return

  const toast = document.createElement('div')
  toast.className = 'toast toast-' + (type === 'error' ? 'error' : 'success')

  const iconName = type === 'error' ? 'circle-x' : 'circle-check'
  toast.innerHTML = '<i data-lucide="' + iconName + '" class="w-[18px] h-[18px] shrink-0 ' + (type === 'error' ? 'text-red-400' : 'text-green-400') + '"></i>'
    + '<span>' + sanitise(message) + '</span>'

  container.appendChild(toast)
  lucide.createIcons()

  requestAnimationFrame(function () {
    setTimeout(function () {
      toast.classList.add('toast-exit')
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast)
      }, 300)
    }, 2800)
  })
}
