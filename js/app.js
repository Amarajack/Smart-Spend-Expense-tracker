(function main () {
  'use strict'

  initTheme()
  lucide.createIcons()

  /* ---- Chart instances ---- */
  let dailyChart = null
  let monthlyChart = null

  /* ---- Modal state ---- */
  let editingId = null

  /* ---- Subscribe store to UI ---- */
  store.subscribe(function (expenses) {
    renderAll(expenses)
    updateCharts(expenses)
  })

  /* ---- Initial render ---- */
  renderAll(store.getAll())

  /* ---- Charts ---- */
  function initCharts () {
    if (typeof Chart === 'undefined') return
    const dailyCtx = document.getElementById('dailyChart')
    const monthlyCtx = document.getElementById('monthlyChart')

    if (dailyCtx) {
      dailyChart = new Chart(dailyCtx.getContext('2d'), {
        type: 'bar',
        data: { labels: [], datasets: [{ label: 'Spending', data: [], backgroundColor: '#B1EC49', borderRadius: 6 }] },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { callback: function (v) { return '₦' + v.toLocaleString() } } },
            x: { grid: { display: false } },
          },
        },
      })
    }

    if (monthlyCtx) {
      monthlyChart = new Chart(monthlyCtx.getContext('2d'), {
        type: 'bar',
        data: { labels: [], datasets: [{ label: 'Spending', data: [], backgroundColor: '#0E1928', borderRadius: 6 }] },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { callback: function (v) { return '₦' + v.toLocaleString() } } },
            x: { grid: { display: false } },
          },
        },
      })
    }
  }

  function updateCharts (expenses) {
    if (!dailyChart && !monthlyChart) return

    const dailyData = store.getDailyTotals(7)
    const monthlyData = store.getMonthlyTotals(6)

    if (dailyChart) {
      dailyChart.data.labels = dailyData.map(function (d) {
        const dt = new Date(d.date + 'T00:00:00')
        return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      })
      dailyChart.data.datasets[0].data = dailyData.map(function (d) { return d.total })
      dailyChart.update('none')
    }

    if (monthlyChart) {
      monthlyChart.data.labels = monthlyData.map(function (d) {
        const dt = new Date(d.month + '-01T00:00:00')
        return dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      })
      monthlyChart.data.datasets[0].data = monthlyData.map(function (d) { return d.total })
      monthlyChart.data.datasets[0].backgroundColor = monthlyData.map(function (d) {
        return d.month.endsWith('-06') ? '#dc2f02' : '#0E1928'
      })
      monthlyChart.update('none')
    }
  }

  /* ---- Modal ---- */
  const overlay = document.getElementById('modalOverlay')
  const modalTitle = document.getElementById('modalTitle')
  const modalSubmitText = document.getElementById('modalSubmitText')
  const modalSubmitIcon = document.getElementById('modalSubmitIcon')
  const form = document.getElementById('expenseForm')
  const nameInput = document.getElementById('expenseName')
  const amountInput = document.getElementById('expenseAmount')
  const categorySelect = document.getElementById('expenseCategory')
  const dateInput = document.getElementById('expenseDate')

  function openModal (expense) {
    if (expense) {
      editingId = expense.id
      modalTitle.textContent = 'Edit Expense'
      modalSubmitText.textContent = 'Update'
      modalSubmitIcon.setAttribute('data-lucide', 'check')
      nameInput.value = expense.name
      amountInput.value = expense.amount
      categorySelect.value = expense.category || 'other'
      dateInput.value = expense.date || new Date().toISOString().slice(0, 10)
    } else {
      editingId = null
      modalTitle.textContent = 'Add Expense'
      modalSubmitText.textContent = 'Add Expense'
      modalSubmitIcon.setAttribute('data-lucide', 'plus')
      form.reset()
      dateInput.value = new Date().toISOString().slice(0, 10)
    }
    overlay.classList.remove('hidden')
    document.body.style.overflow = 'hidden'
    lucide.createIcons()
    nameInput.focus()
  }

  function closeModal () {
    overlay.classList.add('hidden')
    document.body.style.overflow = ''
    editingId = null
  }

  /* FAB */
  document.getElementById('fabAdd').addEventListener('click', function () {
    openModal(null)
  })

  /* Modal close */
  document.getElementById('modalClose').addEventListener('click', closeModal)
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeModal()
  })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) closeModal()
  })

  /* ---- Form Submission ---- */
  form.addEventListener('submit', function (e) {
    e.preventDefault()

    const rawName = nameInput.value
    const rawAmount = amountInput.value
    const category = categorySelect.value
    const date = dateInput.value

    const name = sanitise(rawName).trim()
    if (!name) {
      showToast('Please enter an expense name.', 'error')
      nameInput.focus()
      return
    }

    const amount = parseFloat(rawAmount)
    if (isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid amount greater than zero.', 'error')
      amountInput.focus()
      return
    }
    if (!Number.isFinite(amount) || amount > 999999999) {
      showToast('Amount is too large.', 'error')
      amountInput.focus()
      return
    }

    if (editingId) {
      store.updateExpense(editingId, { name, amount, category, date })
      showToast(sanitise(name) + ' \u2014 updated!', 'success')
    } else {
      const expense = store.addExpense({ name, amount, category, date })
      showToast(sanitise(expense.name) + ' \u2014 added successfully!', 'success')
    }

    closeModal()
  })

  /* ---- Amount input sanitisation ---- */
  amountInput.addEventListener('input', function () {
    this.value = this.value.replace(/[^0-9.]/g, '')
    const parts = this.value.split('.')
    if (parts.length > 2) {
      this.value = parts[0] + '.' + parts.slice(1).join('')
    }
    if (parts[1] && parts[1].length > 2) {
      this.value = parts[0] + '.' + parts[1].slice(0, 2)
    }
  })

  amountInput.addEventListener('paste', function (e) {
    const paste = (e.clipboardData || window.clipboardData).getData('text')
    if (!/^[0-9.]*$/.test(paste)) {
      e.preventDefault()
    }
  })

  /* ---- Delete: event delegation ---- */
  document.getElementById('expenseListContainer').addEventListener('click', function (e) {
    const btn = e.target.closest('.delete-btn')
    if (!btn) return
    const id = btn.getAttribute('data-id')
    if (!id) return

    const expense = store.getById(id)
    if (!expense) return

    store.deleteExpense(id)
    showToast(sanitise(expense.name) + ' \u2014 removed.', 'success')
  })

  /* ---- Edit: event delegation ---- */
  document.getElementById('expenseListContainer').addEventListener('click', function (e) {
    const btn = e.target.closest('.edit-btn')
    if (!btn) return
    const id = btn.getAttribute('data-id')
    if (!id) return

    const expense = store.getById(id)
    if (!expense) return

    openModal(expense)
  })

  /* ---- Budget ---- */
  document.addEventListener('click', function (e) {
    const setBtn = e.target.closest('#setBudgetBtn')
    if (setBtn) {
      e.preventDefault()
      promptBudget()
      return
    }
    const editBtn = e.target.closest('#editBudgetBtn')
    if (editBtn) {
      e.preventDefault()
      promptBudget()
    }
  })

  function promptBudget () {
    const current = store.getBudget()
    const input = prompt('Set monthly budget (\u20A6):', current || '')
    if (input !== null && input.trim() !== '') {
      const amount = parseFloat(input)
      if (!isNaN(amount) && amount >= 0) {
        store.setBudget(Math.round(amount * 100) / 100)
        showToast('Budget updated!', 'success')
      } else {
        showToast('Please enter a valid amount.', 'error')
      }
    }
  }

  /* ---- Theme Toggle ---- */
  document.getElementById('themeToggle').addEventListener('click', function () {
    toggleTheme()
    lucide.createIcons()
  })

  /* ---- Init after DOM ready ---- */
  initCharts()
  updateCharts(store.getAll())

  window.addEventListener('beforeunload', function () {
    if (dailyChart) dailyChart.destroy()
    if (monthlyChart) monthlyChart.destroy()
  })
})()
