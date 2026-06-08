/**
 * Smart Spend — Theme Manager
 *
 * Lifecycle:
 *   1. On load, read `smartspend-theme` from localStorage.
 *   2. If absent, fall back to `prefers-color-scheme: dark`.
 *   3. Apply the `dark` class on <html> if dark mode is active.
 *   4. Expose a `toggle()` function wired to the header button.
 *   5. Persist every toggle to localStorage (`smartspend-theme`).
 */

const THEME_KEY = 'smartspend-theme'

function resolveInitialTheme () {
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'dark') return 'dark'
  if (stored === 'light') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme (theme) {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

function persistTheme (theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch (e) {
    console.warn('Failed to persist theme:', e)
  }
}

function getCurrentTheme () {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function toggleTheme () {
  const next = getCurrentTheme() === 'dark' ? 'light' : 'dark'
  applyTheme(next)
  persistTheme(next)
}

/* Initialize on DOM ready */
let themeInitialized = false

function initTheme () {
  if (themeInitialized) return
  themeInitialized = true
  applyTheme(resolveInitialTheme())
}

/* Listen for system preference changes */
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (!localStorage.getItem(THEME_KEY)) {
    applyTheme(e.matches ? 'dark' : 'light')
  }
})
