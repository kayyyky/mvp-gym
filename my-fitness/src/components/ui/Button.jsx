const tones = {
  primary: 'royal-gold min-h-12',
  secondary: 'royal-button-glass text-text',
  danger: 'border border-danger text-danger',
}

export default function Button({ type = 'button', tone = 'primary', className = '', ...props }) {
  return (
    <button
      type={type}
      className={`royal-pressable inline-flex min-w-11 items-center justify-center gap-2 rounded-full px-4 py-2 font-semibold disabled:opacity-50 ${tones[tone]} ${className}`}
      {...props}
    />
  )
}
