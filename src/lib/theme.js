import { ref } from 'vue'

const KEY = 'outdraw.theme'

function readSaved() {
  try {
    const val = localStorage.getItem(KEY)
    return val === 'light' || val === 'dark' ? val : 'system'
  } catch {
    return 'system'
  }
}

export const themeMode = ref(readSaved())

export function applyTheme(mode) {
  themeMode.value = mode
  if (mode === 'light' || mode === 'dark') {
    document.documentElement.dataset.theme = mode
  } else {
    delete document.documentElement.dataset.theme
  }
  try {
    if (mode === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, mode)
  } catch {
    // Ignore blocked storage.
  }
}

export function cycleTheme() {
  const order = ['system', 'light', 'dark']
  const next = order[(order.indexOf(themeMode.value) + 1) % order.length]
  applyTheme(next)
}
