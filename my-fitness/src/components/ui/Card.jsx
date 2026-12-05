export default function Card({ className = '', glass = false, ...props }) {
  return <section className={`${glass ? 'royal-glass' : 'royal-card'} rounded-card p-4 ${className}`} {...props} />
}
