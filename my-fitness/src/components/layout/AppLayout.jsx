import { Settings } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useSyncExternalStore } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { DEFAULT_THEME, readThemePreference, subscribeTheme } from '../../features/settings/themePreference.js'
import AmbientParallax from './AmbientParallax.jsx'
import BottomNav from './BottomNav.jsx'

const baseUrl = import.meta.env.BASE_URL

export default function AppLayout() {
  const { pathname } = useLocation()
  const theme = useSyncExternalStore(subscribeTheme, readThemePreference, () => DEFAULT_THEME)
  const isLight = theme === 'claro'
  const prefersReduced = useReducedMotion()
  const { scrollY } = useScroll()
  const headerY = useTransform(scrollY, [0, 140], [0, 18])
  const headerOpacity = useTransform(scrollY, [0, 140], [1, 0.78])

  useEffect(() => {
    window.scrollTo?.(0, 0)
  }, [pathname])

  return (
    <>
      <AmbientParallax />
      <div className="safe-pt safe-pb-nav relative z-10 mx-auto w-full max-w-md px-4 sm:px-5">
        <motion.header
          style={prefersReduced ? undefined : { y: headerY, opacity: headerOpacity }}
          className="mb-5 flex items-center justify-between gap-3 will-change-transform"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={`${baseUrl}assets/brand/${isLight ? 'mvp-symbol-light.png' : 'mvp-symbol.png'}`}
              alt=""
              aria-hidden="true"
              width="28"
              height="28"
              decoding="async"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <img
              src={`${baseUrl}assets/brand/${isLight ? 'logo-mvp-light.png' : 'logo-mvp.png'}`}
              alt="MVP"
              width="56"
              height="28"
              decoding="async"
              className="hidden h-6 w-auto shrink-0 object-contain min-[340px]:block"
            />
            <span className="sr-only">MVP</span>
          </div>
          <NavLink
            to="/ajustes"
            aria-label="Ajustes"
            className="royal-button-glass royal-tab royal-pressable grid size-11 shrink-0 place-items-center rounded-full"
          >
            <Settings size={20} strokeWidth={1.85} aria-hidden="true" />
          </NavLink>
        </motion.header>
        <main><Outlet /></main>
      </div>
      <BottomNav />
    </>
  )
}
