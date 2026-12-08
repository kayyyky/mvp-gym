import { motion } from 'motion/react'
import { useId } from 'react'

const BAR_TONES = {
  primary: {
    background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-primary, #E7C77D) 72%, #C99B3B), var(--color-primary, #E7C77D))',
    glow: '0 0 12px color-mix(in srgb, var(--color-primary, #E7C77D) 45%, transparent)',
  },
  success: {
    background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-success, #80D8AD) 75%, #3BB273), var(--color-success, #80D8AD))',
    glow: '0 0 12px color-mix(in srgb, var(--color-success, #80D8AD) 45%, transparent)',
  },
  warning: {
    background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-warning, #F3B76B) 75%, #D9822B), var(--color-warning, #F3B76B))',
    glow: '0 0 12px color-mix(in srgb, var(--color-warning, #F3B76B) 45%, transparent)',
  },
  purple: {
    background: 'linear-gradient(90deg, color-mix(in srgb, var(--color-ambient-purple, #5F308B) 85%, #8E54E9), #C09BFF)',
    glow: '0 0 12px rgba(166, 124, 232, 0.45)',
  },
}

const RING_GRADIENTS = {
  primary: {
    stops: [
      'var(--color-ring-start, #FAF0CC)',
      'var(--color-ring-mid, var(--color-primary, #E7C77D))',
      'var(--color-ring-end, #B88933)',
    ],
    track: 'rgba(231, 199, 125, 0.24)',
    glowColor: 'var(--color-ring-mid, var(--color-primary, #E7C77D))',
  },
  success: {
    stops: ['#C7F9E0', 'var(--color-success, #80D8AD)', '#34A874'],
    track: 'rgba(128, 216, 173, 0.22)',
    glowColor: 'var(--color-success, #80D8AD)',
  },
  warning: {
    stops: ['#FDE68A', 'var(--color-warning, #FBBF24)', '#D97706'],
    track: 'rgba(251, 191, 36, 0.22)',
    glowColor: 'var(--color-warning, #FBBF24)',
  },
  purple: {
    stops: ['#DFC8FF', '#C09BFF', '#7E4BC2'],
    track: 'rgba(192, 155, 255, 0.22)',
    glowColor: '#C09BFF',
  },
}

function clampProgressPercent(value, max = 100) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const safeValue = Number.isFinite(value) && value > 0 ? value : 0
  return Math.max(0, Math.min(100, (safeValue / safeMax) * 100))
}

/**
 * Barra de progresso animada Royal Liquid Glass com preenchimento suave via Motion.
 */
export function AnimatedProgressBar({
  value = 0,
  max = 100,
  tone = 'primary',
  heightClass = 'h-2',
  label,
  showGlow = true,
  animateFromZero = true,
  transition,
  className = '',
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const safeValue = Number.isFinite(value) && value > 0 ? value : 0
  const pct = clampProgressPercent(safeValue, safeMax)
  const palette = BAR_TONES[tone] ?? BAR_TONES.primary

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(safeMax)}
      aria-valuenow={Math.min(Math.round(safeValue), Math.round(safeMax))}
      className={`relative w-full overflow-hidden rounded-full border border-border bg-surface-elevated/90 ${heightClass} ${className}`}
    >
      <motion.div
        initial={animateFromZero ? { width: '0%' } : false}
        animate={{ width: `${pct}%` }}
        transition={transition ?? { duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
        className="h-full rounded-full"
        style={{
          backgroundImage: palette.background,
          boxShadow: showGlow && pct > 0 ? palette.glow : undefined,
        }}
      />
    </div>
  )
}

/**
 * Círculo de progresso animado (SVG + motion.circle) com trilha dourada opaca e degradê luminoso.
 */
export function AnimatedProgressRing({
  value = 0,
  max = 100,
  viewBoxSize = 64,
  radius = 27,
  strokeWidth = 4,
  tone = 'primary',
  trackColor,
  glow = true,
  animateFromEmpty = true,
  transition,
  nativeProgressLabel,
  className = 'size-16',
  children,
}) {
  const rawId = useId()
  const gradientId = `ring-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const safeValue = Number.isFinite(value) && value > 0 ? value : 0
  const ratio = Math.max(0, Math.min(1, safeValue / safeMax))
  const center = viewBoxSize / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - ratio)
  const palette = RING_GRADIENTS[tone] ?? RING_GRADIENTS.primary
  const resolvedTrack = trackColor ?? palette.track

  return (
    <div className={`relative grid shrink-0 place-items-center ${className}`}>
      {nativeProgressLabel && (
        <progress
          className="sr-only"
          aria-label={nativeProgressLabel}
          value={Math.min(safeValue, safeMax)}
          max={safeMax}
        />
      )}
      <svg
        className="absolute inset-0 size-full -rotate-90 overflow-visible"
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.stops[0]} />
            <stop offset="52%" stopColor={palette.stops[1]} />
            <stop offset="100%" stopColor={palette.stops[2]} />
          </linearGradient>
        </defs>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={resolvedTrack}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={animateFromEmpty ? { strokeDashoffset: circumference } : false}
          animate={{
            strokeDashoffset: dashOffset,
            opacity: ratio > 0 ? 1 : 0,
          }}
          transition={transition ?? { duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          style={
            glow && ratio > 0
              ? { filter: `drop-shadow(0 0 7px color-mix(in srgb, ${palette.glowColor} 58%, transparent))` }
              : undefined
          }
        />
      </svg>
      {children}
    </div>
  )
}
