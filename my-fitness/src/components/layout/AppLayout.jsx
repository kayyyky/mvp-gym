import { Settings } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import AmbientParallax from './AmbientParallax.jsx'
import BottomNav from './BottomNav.jsx'

const baseUrl = import.meta.env.BASE_URL

export default function AppLayout() {
  const { pathname } = useLocation()
  const prefersReduced = useReducedMotion()
  const { scrollY } = useScroll()
  const headerY = useTransform(scrollY, [0, 140], [0, 18])
  const headerOpacity = useTransform(scrollY, [0, 140], [1, 0.78])

  useEffect(() => {
    window.scrollTo?.({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <>
      <AmbientParallax />
      <div className="safe-pt safe-pb-nav relative mx-auto w-full max-w-md px-4 sm:px-5">
        <motion.header
          style={prefersReduced ? undefined : { y: headerY, opacity: headerOpacity }}
          className="mb-5 flex items-center justify-between gap-3 will-change-transform"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={`${baseUrl}assets/brand/mvp-symbol.png`}
              alt=""
              aria-hidden="true"
              width="28"
              height="28"
              decoding="async"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <img
              src={`${baseUrl}assets/brand/logo-mvp.png`}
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
