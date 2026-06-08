/**
 * Smart Spend — Application Entry Point
 *
 * Lifecycle:
 *   1. Initialise theme from localStorage / system preference.
 *   2. Subscribe the store to re-render the UI on every state change.
 *   3. Wire the Add Expense form with validation.
 *   4. Delegate delete clicks via event delegation.
 *   5. Perform initial render.
 */

(function main () {
  'use strict'

  /* ---- Bootstrap ---- */
  initTheme()
  lucide.createIcons()


  /* ---- Subscribe store to UI ---- */
  const unsubscribe = store.subscribe(renderAll)


  /* ---- Initial render ---- */
  renderAll(store.getAll())


  /* ---- Add Expense Form ---- */
  const form = document.getElementById('expenseForm')
  const nameInput = document.getElementById('expenseName')
  const amountInput = document.getElementById('expenseAmount')

  form.addEventListener('submit', function (e) {
    e.preventDefault()

    const rawName = nameInput.value
    const rawAmount = amountInput.value

    /* --- Validation --- */

    // Strip HTML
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

    /* --- Persist --- */
    const expense = store.addExpense({ name, amount })

    /* --- Feedback --- */
    showToast(`${sanitise(expense.name)} — added successfully!`, 'success')

    /* --- Reset --- */
    form.reset()
    nameInput.focus()
  })


  /* ---- Amount input: strip non-numeric characters on input ---- */
  amountInput.addEventListener('input', function () {
    this.value = this.value.replace(/[^0-9.]/g, '')
    // Ensure only one decimal point
    const parts = this.value.split('.')
    if (parts.length > 2) {
      this.value = parts[0] + '.' + parts.slice(1).join('')
    }
    if (parts[1] && parts[1].length > 2) {
      this.value = parts[0] + '.' + parts[1].slice(0, 2)
    }
  })

  /* Block invalid paste content */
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
    showToast(`${sanitise(expense.name)} — removed.`, 'success')
  })


  /* ---- Theme Toggle ---- */
  document.getElementById('themeToggle').addEventListener('click', function () {
    toggleTheme()
    lucide.createIcons()
  })


  /* ---- Cleanup on page unload (optional) ---- */
  window.addEventListener('beforeunload', function () {
    unsubscribe()
  })

})()
