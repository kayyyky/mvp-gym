import { NavLink } from 'react-router-dom'

export default function WorkoutTabs() {
  return (
    <nav aria-label="Seções de Treinos" className="grid grid-cols-2 gap-2">
      <NavLink end to="/treinos" className="royal-tab royal-button-glass grid place-items-center rounded-full px-3 text-sm font-semibold">Musculação</NavLink>
      <NavLink to="/treinos/cardio" className="royal-tab royal-button-glass grid place-items-center rounded-full px-3 text-sm font-semibold">Cardio</NavLink>
    </nav>
  )
}
