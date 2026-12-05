import { ChartNoAxesCombined, Dumbbell, House, Utensils } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'

const tabs = [
  { to: '/', label: 'Início', icon: House },
  { to: '/treinos', label: 'Treinos', icon: Dumbbell },
  { to: '/dieta', label: 'Dieta', icon: Utensils },
  { to: '/evolucao', label: 'Evolução', icon: ChartNoAxesCombined },
]

export default function BottomNav() {
  const [keyboardOpen, setKeyboardOpen] = useState(false)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const refresh = () => {
      const focused = document.activeElement?.matches('input, textarea, [contenteditable=true]')
      setKeyboardOpen(Boolean(focused && viewport.scale === 1 && window.innerHeight - viewport.height > 140))
    }
    viewport.addEventListener('resize', refresh)
    document.addEventListener('focusin', refresh)
    document.addEventListener('focusout', refresh)
    return () => {
      viewport.removeEventListener('resize', refresh)
      document.removeEventListener('focusin', refresh)
      document.removeEventListener('focusout', refresh)
    }
  }, [])

  return (
    <nav
      aria-label="Navegação principal"
      hidden={keyboardOpen}
      className="royal-glass royal-floating-nav"
    >
      <ul className="grid grid-cols-4 items-center gap-1">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className="royal-tab flex min-h-14 min-w-11 flex-col items-center justify-center gap-1 rounded-full text-xs font-medium aria-[current=page]:font-semibold"
            >
              <Icon size={22} strokeWidth={1.85} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
