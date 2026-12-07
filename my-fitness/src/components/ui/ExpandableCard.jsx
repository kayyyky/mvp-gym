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
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleToggle}
        className="royal-pressable flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-text">{title}</span>
            {badge}
          </span>
          {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 text-muted transition-transform duration-200 ${isOpen ? 'rotate-180 text-primary' : ''}`}
        />
      </button>
      <div id={panelId} className="royal-expand-body" data-open={isOpen ? 'true' : 'false'}>
        <div className="royal-expand-inner">
          <div className="mt-3 grid gap-3 border-t border-border pt-3">{children}</div>
        </div>
      </div>
    </Card>
  )
}
