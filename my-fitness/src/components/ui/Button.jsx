import { motion } from 'motion/react'

const tones = {
  primary: 'royal-gold min-h-12',
  secondary: 'royal-button-glass text-text',
  danger: 'border border-danger text-danger',
}

export default function Button({ type = 'button', tone = 'primary', className = '', disabled, ...props }) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.93, filter: 'brightness(1.16)' }}
      whileHover={disabled ? undefined : { filter: 'brightness(1.07)' }}
      transition={{ type: 'spring', stiffness: 520, damping: 28, mass: 0.6 }}
      className={`royal-pressable inline-flex min-w-11 items-center justify-center gap-2 rounded-full px-4 py-2 font-semibold disabled:opacity-50 ${tones[tone]} ${className}`}
      {...props}
    />
  )
}
