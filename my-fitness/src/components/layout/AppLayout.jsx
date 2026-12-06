import { Settings } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'

const baseUrl = import.meta.env.BASE_URL

export default function AppLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo?.({ top: 0, behavior: 'instant' })
  }, [pathname])
  return (
    <>
      <div className="safe-pt safe-pb-nav mx-auto w-full max-w-md px-4 sm:px-5">
        <header className="mb-5 flex items-center justify-between gap-3">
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
            className="royal-button-glass royal-tab grid size-11 shrink-0 place-items-center rounded-full"
          >
            <Settings size={20} strokeWidth={1.85} aria-hidden="true" />
          </NavLink>
        </header>
        <main><Outlet /></main>
      </div>
      <BottomNav />
    </>
  )
}
