import { Check } from 'lucide-react'

export default function SuccessCheck({ label = '', compact = false, className = '' }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={`royal-success-pop inline-flex items-center gap-1.5 rounded-full border border-success/50 bg-success/15 font-semibold text-success ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${className}`}
    >
      <span className="grid size-4 shrink-0 place-items-center rounded-full bg-success text-on-primary" aria-hidden="true">
        <Check size={11} strokeWidth={2.8} />
      </span>
      {label && <span>{label}</span>}
    </span>
  )
}
