import { useRef, useState } from 'react'

/**
 * Linha com suporte a gesto de arrastar para a esquerda (Swipe Actions) para revelar botões rápidos.
 */
export default function SwipeActionRow({ actions = [], className = '', children }) {
  const [offsetX, setOffsetX] = useState(0)
  const [open, setOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const startRef = useRef(null)
  const maxReveal = Math.max(88, actions.length * 80)

  function onTouchStart(event) {
    const touch = event.touches[0]
    startRef.current = { x: touch.clientX, y: touch.clientY, baseOffset: open ? -maxReveal : 0, locked: null }
  }

  function onTouchMove(event) {
    const start = startRef.current
    if (!start) return
    const touch = event.touches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (start.locked === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      start.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (start.locked === 'x') setDragging(true)
    }
    if (start.locked !== 'x') return
    const next = Math.max(-maxReveal, Math.min(0, start.baseOffset + dx))
    setOffsetX(next)
  }

  function onTouchEnd() {
    const start = startRef.current
    startRef.current = null
    setDragging(false)
    if (!start || start.locked !== 'x') return
    const shouldOpen = offsetX < -maxReveal * 0.42
    setOpen(shouldOpen)
    setOffsetX(shouldOpen ? -maxReveal : 0)
  }

  function close() {
    setOpen(false)
    setOffsetX(0)
  }

  return (
    <div className={`relative overflow-hidden rounded-card ${className}`}>
      {actions.length > 0 && (
        <div
          className="absolute inset-y-0 right-0 flex items-stretch gap-1.5 p-2"
          aria-hidden={!open}
        >
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                close()
                action.onClick?.()
              }}
              className={`royal-pressable flex min-w-[72px] flex-col items-center justify-center gap-1 rounded-2xl px-2.5 text-xs font-semibold ${
                action.tone === 'danger'
                  ? 'border border-danger/60 bg-danger/20 text-danger'
                  : 'border border-primary/50 bg-primary/20 text-primary'
              }`}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={() => { if (open) close() }}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: dragging ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  )
}
