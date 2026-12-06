import { useEffect, useRef } from 'react'
import { observeScrollReveal } from '../../utils/scrollReveal.js'

export default function Card({ className = '', glass = false, reveal = !glass, ...props }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!reveal) return undefined
    return observeScrollReveal(ref.current)
  }, [reveal])

  return (
    <section
      ref={ref}
      className={`${glass ? 'royal-glass' : 'royal-card'} ${reveal ? 'royal-reveal' : ''} rounded-card p-4 ${className}`}
      {...props}
    />
  )
}
