import { motion, useAnimation } from 'motion/react'
import { useState } from 'react'
import { haptic } from '../../utils/haptics.js'

/**
 * Linha interativa com gesto Swipe-Left (Motion drag) compatível com iOS Touch e desktop drag.
 */
export default function SwipeActionRow({ actions = [], className = '', rounded = 'rounded-card', children }) {
  const [open, setOpen] = useState(false)
  const controls = useAnimation()
  const buttonWidth = actions.length >= 3 ? 68 : 78
  const maxReveal = Math.max(88, actions.length * (buttonWidth + 6) + 12)

  function snapTo(shouldOpen, triggerHaptic = false) {
    if (triggerHaptic && shouldOpen !== open) haptic('medium')
    setOpen(shouldOpen)
    void controls.start({
      x: shouldOpen ? -maxReveal : 0,
      transition: { type: 'spring', stiffness: 420, damping: 34 },
    })
  }

  return (
    <div className={`relative overflow-hidden ${rounded} ${className}`}>
      {actions.length > 0 && (
        <div
          className="absolute inset-y-0 right-0 flex items-stretch gap-1.5 p-1.5"
          aria-hidden={!open}
        >
          {actions.map((action) => (
            <motion.button
              key={action.label}
              type="button"
              whileTap={{ scale: 0.93 }}
              tabIndex={open ? 0 : -1}
              onClick={() => {
                haptic(action.tone === 'danger' ? 'warning' : 'medium')
                snapTo(false)
                action.onClick?.()
              }}
              style={{ minWidth: `${buttonWidth}px` }}
              className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 text-[11px] font-semibold ${
                action.tone === 'danger'
                  ? 'border border-danger/60 bg-danger/20 text-danger'
                  : action.tone === 'secondary'
                    ? 'border border-border bg-surface-elevated text-text'
                    : 'border border-primary/50 bg-primary/20 text-primary'
              }`}
            >
              {action.icon}
              <span>{action.label}</span>
            </motion.button>
          ))}
        </div>
      )}

      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -maxReveal, right: 0 }}
        dragElastic={0.1}
        animate={controls}
        onDragEnd={(_, info) => {
          const shouldOpen = open
            ? info.offset.x < 32 && info.velocity.x < 250
            : info.offset.x < -36 || info.velocity.x < -280
          snapTo(shouldOpen, true)
        }}
        onClick={() => {
          if (open) snapTo(false)
        }}
        className="relative cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'pan-y' }}
      >
        {children}
        {actions.length > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-1.5 h-7 w-1 -translate-y-1/2 rounded-full bg-white/15"
          />
        )}
      </motion.div>
    </div>
  )
}
