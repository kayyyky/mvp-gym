import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

const isBrowser = typeof window !== 'undefined'

export default function Card({ className = '', glass = false, reveal = !glass, ...props }) {
  const [forceVisible, setForceVisible] = useState(false)
  const baseClass = `${glass ? 'royal-glass' : 'royal-card'} rounded-card p-4 ${className}`

  useEffect(() => {
    if (!reveal || !isBrowser) return undefined
    // Garante que nenhum card alto possa ficar preso em opacity: 0 no Safari iOS
    const fallback = window.setTimeout(() => setForceVisible(true), 450)
    return () => window.clearTimeout(fallback)
  }, [reveal])

  if (!reveal || !isBrowser) {
    return <section className={baseClass} {...props} />
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 22, scale: 0.985 }}
      animate={forceVisible ? { opacity: 1, y: 0, scale: 1 } : undefined}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className={baseClass}
      {...props}
    />
  )
}
