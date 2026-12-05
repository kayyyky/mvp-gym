import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout.jsx'
import DashboardPage from '../features/dashboard/DashboardPage.jsx'
import NutritionPage from '../features/nutrition/NutritionPage.jsx'
import ProgressPage from '../features/progress/ProgressPage.jsx'
import SettingsPage from '../features/settings/SettingsPage.jsx'
import WorkoutsPage from '../features/workouts/WorkoutsPage.jsx'

const RoutinePage = lazy(() => import('../features/workouts/RoutinePage.jsx'))
const SessionPage = lazy(() => import('../features/workouts/SessionPage.jsx'))
const CardioPage = lazy(() => import('../features/workouts/CardioPage.jsx'))

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="treinos" element={<WorkoutsPage />} />
        <Route path="treinos/cardio" element={<Suspense fallback={<p role="status">Carregando cardio…</p>}><CardioPage /></Suspense>} />
        <Route path="treinos/fichas/:id" element={<Suspense fallback={<p role="status">Carregando ficha…</p>}><RoutinePage /></Suspense>} />
        <Route path="treinos/sessao/:id" element={<Suspense fallback={<p role="status">Carregando sessão…</p>}><SessionPage /></Suspense>} />
        <Route path="dieta" element={<NutritionPage />} />
        <Route path="evolucao" element={<ProgressPage />} />
        <Route path="ajustes" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function AppRouter() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  )
}
