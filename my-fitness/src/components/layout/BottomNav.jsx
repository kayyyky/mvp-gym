import { ChartNoAxesCombined, Dumbbell, House, Utensils } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

const tabs = [
  { to: '/', label: 'Início', icon: House },
  { to: '/treinos', label: 'Treinos', icon: Dumbbell },
  { to: '/dieta', label: 'Dieta', icon: Utensils },
  { to: '/evolucao', label: 'Evolução', icon: ChartNoAxesCombined },
]

function isTabActive(pathname, to) {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

export default function BottomNav() {
  const { pathname } = useLocation()
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return undefined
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.nav
      aria-label="Navegação principal"
      hidden={keyboardOpen}
      initial={false}
      animate={{
        y: keyboardOpen ? 96 : 0,
        scale: scrolled ? 0.985 : 1,
      }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className="royal-glass royal-floating-nav"
      style={{
        boxShadow: scrolled
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 14px 36px rgba(8, 5, 15, 0.56)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 10px 28px rgba(8, 5, 15, 0.42)',
      }}
    >
      <ul className="grid grid-cols-4 items-center gap-1">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active = isTabActive(pathname, to)
          return (
            <li key={to} className="relative">
              <NavLink
                to={to}
                end={to === '/'}
                className="relative flex min-h-14 min-w-11 flex-col items-center justify-center gap-1 rounded-full text-xs font-medium text-muted transition-colors hover:text-text aria-[current=page]:font-semibold aria-[current=page]:text-primary"
              >
                {active && (
                  <motion.span
                    layoutId="floating-nav-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border border-primary/50"
                    style={{
                      background: 'color-mix(in srgb, var(--color-ambient-purple) 45%, var(--color-surface))',
                      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 2px 10px rgba(8, 5, 15, 0.28)',
                    }}
                  />
                )}
                <motion.span
                  whileTap={{ scale: 0.88 }}
                  animate={active ? { y: -1, scale: 1.06 } : { y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                  className="relative z-10 flex flex-col items-center justify-center gap-1"
                >
                  <Icon size={22} strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
                  <span>{label}</span>
                </motion.span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </motion.nav>
  )
}
