const VIBRATE_PATTERNS = {
  light: 10,
  medium: 18,
  success: [14, 42, 24],
  warning: [24, 36, 24],
}

let iosSwitchLabel = null
let globalInitialized = false

function triggerIosSwitchHaptic() {
  if (typeof document === 'undefined' || !document.body) return
  try {
    if (!iosSwitchLabel || !iosSwitchLabel.isConnected) {
      const label = document.createElement('label')
      label.setAttribute('aria-hidden', 'true')
      label.style.position = 'fixed'
      label.style.width = '1px'
      label.style.height = '1px'
      label.style.opacity = '0'
      label.style.pointerEvents = 'none'
      label.style.overflow = 'hidden'
      label.style.left = '-9999px'

      const input = document.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('switch', '')
      input.tabIndex = -1
      label.appendChild(input)
      document.body.appendChild(label)
      iosSwitchLabel = label
    }
    iosSwitchLabel.click()
  } catch {
    // Ignore restricted DOM environments
  }
}

/**
 * Dispara feedback tátil compatível com Android (Vibration API) e iPhone (Safari iOS 17.4+ switch Taptic).
 * Estilos: 'light' | 'medium' | 'success' | 'warning'.
 */
export function haptic(style = 'light') {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return
  const pattern = VIBRATE_PATTERNS[style] ?? VIBRATE_PATTERNS.light

  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern)
      return
    } catch {
      // Fallback below
    }
  }

  // Safari iOS (sem navigator.vibrate) usa o controle nativo <input type="checkbox" switch>
  triggerIosSwitchHaptic()
  if (style === 'success' || style === 'warning') {
    window.setTimeout(() => triggerIosSwitchHaptic(), 75)
  }
}

const INTERACTIVE_SELECTOR = 'button:not(:disabled), a[href], select:not(:disabled), input[type="checkbox"]:not(:disabled), input[type="radio"]:not(:disabled), [role="tab"], [role="switch"], [role="button"]'

/**
 * Registra delegação global para disparar feedback tátil leve em qualquer botão, aba ou controle interativo.
 */
export function initGlobalHaptics() {
  if (typeof document === 'undefined' || globalInitialized) return
  globalInitialized = true

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest(INTERACTIVE_SELECTOR) : null
    if (!target || target === iosSwitchLabel || iosSwitchLabel?.contains(target)) return
    haptic('light')
  }, { passive: true, capture: true })
}
