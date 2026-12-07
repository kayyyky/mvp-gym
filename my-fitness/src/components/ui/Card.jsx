import { motion } from 'motion/react'

const isBrowser = typeof window !== 'undefined'

export default function Card({ className = '', glass = false, reveal = !glass, ...props }) {
  const baseClass = `${glass ? 'royal-glass' : 'royal-card'} rounded-card p-4 ${className}`

  if (!reveal || !isBrowser) {
    return <section className={baseClass} {...props} />
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 26, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className={baseClass}
      {...props}
    />
  )
}
