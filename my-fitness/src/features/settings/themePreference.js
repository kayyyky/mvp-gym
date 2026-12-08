const THEME_STORAGE_KEY = 'my-fitness:theme'

export const DEFAULT_THEME = 'roxo'

export const APP_THEMES = [
  {
    id: 'roxo',
    name: 'Roxo',
    themeColor: '#10091b',
    sphereGradient:
      'radial-gradient(circle at 30% 28%, #f5e4b5 0%, #5f308b 38%, #21152f 74%, #10091b 100%)',
  },
  {
    id: 'preto',
    name: 'Preto',
    themeColor: '#050507',
    sphereGradient:
      'radial-gradient(circle at 30% 26%, #e7c77d 0%, #312340 26%, #121218 58%, #000000 100%)',
  },
  {
    id: 'claro',
    name: 'Claro',
    themeColor: '#faf8ff',
    sphereGradient:
      'radial-gradient(circle at 28% 26%, #ffffff 0%, #f6f1ff 42%, #cbb0ee 74%, #e7c77d 100%)',
  },
]

const VALID_THEME_IDS = new Set(APP_THEMES.map((theme) => theme.id))
const listeners = new Set()

function normalizeTheme(themeId) {
  return VALID_THEME_IDS.has(themeId) ? themeId : DEFAULT_THEME
}

function notifyListeners() {
  for (const listener of listeners) {
    listener()
  }
}

function applyThemeToDocument(themeId) {
  if (typeof document === 'undefined') return
  const safeId = normalizeTheme(themeId)
  document.documentElement.dataset.theme = safeId
  const meta = document.querySelector?.('meta[name="theme-color"]')
  const match = APP_THEMES.find((item) => item.id === safeId)
  if (meta && match) {
    meta.setAttribute('content', match.themeColor)
  }
}

export function subscribeTheme(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function readThemePreference() {
  if (typeof document === 'undefined') return DEFAULT_THEME
  return normalizeTheme(document.documentElement.dataset.theme)
}

export function loadThemePreference() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    const themeId = normalizeTheme(saved)
    applyThemeToDocument(themeId)
    notifyListeners()
    return themeId
  } catch {
    applyThemeToDocument(DEFAULT_THEME)
    notifyListeners()
    return DEFAULT_THEME
  }
}

export function setThemePreference(themeId) {
  const safeId = normalizeTheme(themeId)
  applyThemeToDocument(safeId)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, safeId)
  } catch {
    // The preference still applies for the current visit.
  }
  notifyListeners()
  return safeId
}
