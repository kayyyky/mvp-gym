import { Undo2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContext } from './toastContext.js'

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timerRef = useRef(null)

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setToast(null)
  }, [])

  const showToast = useCallback((options) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const payload = typeof options === 'string' ? { message: options } : options
    const id = Date.now()
    setToast({ id, tone: 'default', undoLabel: 'Desfazer', ...payload })
    const duration = payload.durationMs ?? (payload.onUndo ? 5500 : 3500)
    if (duration > 0) {
      timerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current))
      }, duration)
    }
  }, [])

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
  }, [])

  async function handleUndo() {
    const callback = toast?.onUndo
    dismissToast()
    if (callback) await callback()
  }

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toast && (
        <div
          role={toast.tone === 'danger' ? 'alert' : 'status'}
          aria-live="polite"
          className="royal-glass royal-success-pop fixed inset-x-4 bottom-[calc(var(--bottom-nav-height)_+_var(--bottom-nav-inset)_+_var(--safe-bottom)_+_0.75rem)] z-50 mx-auto flex max-w-md items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-lg"
        >
          <p className={`min-w-0 flex-1 text-sm font-medium ${toast.tone === 'danger' ? 'text-danger' : toast.tone === 'success' ? 'text-success' : 'text-text'}`}>
            {toast.message}
          </p>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => void handleUndo()}
              className="royal-pressable inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-primary/50 bg-primary/15 px-3 text-xs font-semibold text-primary"
            >
              <Undo2 size={14} aria-hidden="true" />
              {toast.undoLabel}
            </button>
          )}
          <button
            type="button"
            aria-label="Fechar notificação"
            onClick={dismissToast}
            className="royal-pressable grid size-9 shrink-0 place-items-center rounded-full text-muted hover:text-text"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  )
}
