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
    id: 'claro',
    name: 'Claro',
    themeColor: '#F0FFFF',
    sphereGradient:
      'radial-gradient(circle at 30% 28%, #ffffff 0%, #F0FFFF 36%, #DCDCDC 68%, #A9A9A9 100%)',
  },
]

const VALID_THEME_IDS = new Set(APP_THEMES.map((theme) => theme.id))

function normalizeTheme(themeId) {
  return VALID_THEME_IDS.has(themeId) ? themeId : DEFAULT_THEME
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

export function readThemePreference() {
  if (typeof document === 'undefined') return DEFAULT_THEME
  return normalizeTheme(document.documentElement.dataset.theme)
}

export function loadThemePreference() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    const themeId = normalizeTheme(saved)
    applyThemeToDocument(themeId)
    return themeId
  } catch {
    applyThemeToDocument(DEFAULT_THEME)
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
  return safeId
}
