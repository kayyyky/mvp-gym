import { Settings } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'

export default function AppLayout() {
  return (
    <>
      <div className="safe-pt safe-pb-nav mx-auto w-full max-w-md px-4 sm:px-5">
        <header className="mb-5 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold tracking-wide text-text">My Fitness</span>
          <NavLink to="/ajustes" aria-label="Ajustes" className="royal-button-glass royal-tab grid size-11 shrink-0 place-items-center rounded-full">
            <Settings size={19} aria-hidden="true" />
          </NavLink>
        </header>
        <main><Outlet /></main>
      </div>
      <BottomNav />
    </>
  )
}
