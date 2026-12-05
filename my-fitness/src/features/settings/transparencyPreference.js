const preferenceKey = 'my-fitness:reduce-transparency'

export function readTransparencyPreference() {
  if (typeof document === 'undefined') return false
  return document.documentElement.dataset.reduceTransparency === 'true'
}

export function loadTransparencyPreference() {
  try {
    document.documentElement.dataset.reduceTransparency = String(localStorage.getItem(preferenceKey) === 'true')
  } catch {
    // The browser can restrict localStorage.
  }
}

export function setTransparencyPreference(reduced) {
  document.documentElement.dataset.reduceTransparency = String(reduced)
  try {
    localStorage.setItem(preferenceKey, String(reduced))
  } catch {
    // The preference still applies for the current visit.
  }
}
