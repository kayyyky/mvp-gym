import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { haptic } from '../../utils/haptics.js'
import { ToastContext } from './toastContext.js'

export function ToastProvider({ children }) {
  const [successPopup, setSuccessPopup] = useState(null)
  const successTimerRef = useRef(null)

  const dismissToast = useCallback(() => {
    toast.dismiss()
  }, [])

  const showToast = useCallback((options) => {
    const payload = typeof options === 'string' ? { message: options } : options
    const duration = payload.durationMs ?? (payload.onUndo ? 5500 : 3200)
    const toastOptions = {
      duration,
      action: payload.onUndo
        ? {
            label: payload.undoLabel ?? 'Desfazer',
            onClick: () => {
              haptic('medium')
              void payload.onUndo()
            },
          }
        : undefined,
    }
    if (payload.tone === 'success') {
      haptic('success')
      toast.success(payload.message, toastOptions)
    } else if (payload.tone === 'danger') {
      haptic('warning')
      toast.error(payload.message, toastOptions)
    } else {
      if (payload.onUndo) haptic('warning')
      toast(payload.message, toastOptions)
    }
  }, [])

  const showSuccess = useCallback((options) => {
    haptic('success')
    if (successTimerRef.current) {
      window.clearTimeout(successTimerRef.current)
      successTimerRef.current = null
    }
    const payload = typeof options === 'string' ? { title: options } : options
    const id = Date.now()
    setSuccessPopup({ id, title: payload.title ?? 'Concluído!', subtitle: payload.subtitle ?? '' })
    successTimerRef.current = window.setTimeout(() => {
      setSuccessPopup((current) => (current?.id === id ? null : current))
    }, payload.durationMs ?? 1750)
  }, [])

  useEffect(() => () => {
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, showSuccess }}>
      {children}

      <Toaster
        position="bottom-center"
        theme="dark"
        offset={{ bottom: 'calc(var(--bottom-nav-height) + var(--bottom-nav-inset) + var(--safe-bottom) + 0.75rem)' }}
        mobileOffset={{ bottom: 'calc(var(--bottom-nav-height) + var(--bottom-nav-inset) + var(--safe-bottom) + 0.75rem)' }}
        toastOptions={{
          style: {
            background: 'rgba(44, 27, 65, 0.88)',
            backdropFilter: 'blur(20px) saturate(140%)',
            WebkitBackdropFilter: 'blur(20px) saturate(140%)',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            color: '#f9f7fc',
            borderRadius: '18px',
          },
          actionButtonStyle: {
            background: 'rgba(231, 199, 125, 0.2)',
            color: '#e7c77d',
            border: '1px solid rgba(231, 199, 125, 0.5)',
            borderRadius: '999px',
            fontWeight: 600,
          },
        }}
      />

      <AnimatePresence>
        {successPopup && (
          <motion.div
            key={successPopup.id}
            role="status"
            aria-live="polite"
            initial={{ y: 120, opacity: 0, scale: 0.92 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 120, opacity: 0, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }}
            className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--bottom-nav-height)_+_var(--bottom-nav-inset)_+_var(--safe-bottom)_+_1rem)] z-[70] mx-auto flex max-w-xs items-center gap-3 rounded-3xl border border-success/55 px-4 py-3.5 shadow-2xl"
            style={{
              background: 'rgba(28, 19, 44, 0.92)',
              backdropFilter: 'blur(22px) saturate(150%)',
              WebkitBackdropFilter: 'blur(22px) saturate(150%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 14px 36px rgba(8,5,15,0.55)',
            }}
          >
            <motion.span
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 460, damping: 20, delay: 0.06 }}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-success/60 bg-success/20 text-success"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none">
                <motion.path
                  d="M5 12.5L9.8 17.2L19 7.5"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
                />
              </svg>
            </motion.span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-text">{successPopup.title}</p>
              {successPopup.subtitle && (
                <p className="truncate text-xs text-muted">{successPopup.subtitle}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  )
}
