import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import Card from './Card.jsx'

export default function ExpandableCard({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  className = '',
  children,
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen
  const panelId = useId()

  function handleToggle() {
    const next = !isOpen
    if (controlledOpen === undefined) setInternalOpen(next)
    onToggle?.(next)
  }

  return (
    <Card className={`grid gap-0 ${className}`}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleToggle}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-text">{title}</span>
            {badge}
          </span>
          {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
        </span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={`shrink-0 ${isOpen ? 'text-primary' : 'text-muted'}`}
          aria-hidden="true"
        >
          <ChevronDown size={19} />
        </motion.span>
      </motion.button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 grid gap-3 border-t border-border pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
