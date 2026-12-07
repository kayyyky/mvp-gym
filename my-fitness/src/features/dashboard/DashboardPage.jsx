import { useLiveQuery } from 'dexie-react-hooks'
import { Activity, ArrowUpRight, Dumbbell, Play, Scale } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import { formatDate, localDate } from '../../utils/date.js'
import { sumNutrition } from '../../utils/nutrition.js'
import { formatNumber } from '../../utils/validation.js'
import NutritionSummary from '../nutrition/NutritionSummary.jsx'
import { startWorkoutSession } from '../workouts/workoutService.js'
import { readDashboard } from './dashboardService.js'

const empty = { totals: sumNutrition([]), planned: [], completed: [] }
const linkClass = 'inline-flex items-center font-semibold text-primary'

export default function DashboardPage() {
  const [date, setDate] = useState(() => localDate())
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { totals, planned, completed, active, weight, goals, cardio } = useLiveQuery(() => readDashboard(date), [date], empty)

  async function start(routineId) {
    setStarting(true)
    setError('')
    try {
      const session = await startWorkoutSession(routineId)
      navigate(`/treinos/sessao/${session.id}`)
    } catch (failure) {
      if (failure.existingSession) navigate(`/treinos/sessao/${failure.existingSession.id}`)
      else setError(failure.message)
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">Início</h1>
      <Input label="Data do resumo" type="date" value={date} onChange={(event) => {
        if (event.target.value) setDate(event.target.value)
      }} />
      <NutritionSummary title="Alimentação" totals={totals} goals={goals} />
      {!goals?.calorieGoal && <Link className={linkClass} to="/ajustes">Definir metas</Link>}
      <div className="grid grid-cols-2 items-stretch gap-3" aria-label="Treino e Cardio">
        <Card
          glass
          reveal
          className="flex min-w-0 flex-col justify-between gap-3 border-primary/35 p-3.5"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/15 text-primary">
                <Dumbbell size={17} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-primary/90">
                Força
              </span>
            </div>

            <div>
              <h2 className="text-base font-semibold text-text">Treino</h2>
              <p className="text-[11px] text-muted">Musculação</p>
            </div>

            <div className="space-y-2">
              {active && (
                <Link
                  className="inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-full bg-primary/20 px-2.5 py-1.5 text-center text-xs font-semibold text-primary"
                  to={`/treinos/sessao/${active.id}`}
                >
                  <Play size={13} aria-hidden="true" />
                  <span className="truncate">Retomar {active.routineName}</span>
                </Link>
              )}

              {planned.map((routine) => (
                <div key={routine.id} className="space-y-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text">{routine.name}</p>
                    <p className="text-xs text-muted tabular-nums">{routine.exercises.length} exercícios</p>
                  </div>
                  {date === localDate() && !active && routine.exercises.length > 0 && !completed.some((session) => session.routineId === routine.id) && (
                    <Button
                      tone="primary"
                      className="royal-gold min-h-9 w-full rounded-full px-3 py-1.5 text-xs"
                      disabled={starting}
                      onClick={() => void start(routine.id)}
                    >
                      <Play size={13} aria-hidden="true" />
                      Iniciar
                    </Button>
                  )}
                </div>
              ))}

              {completed.map((session) => (
                <p key={session.id} className="min-w-0">
                  <Link
                    className="inline-flex items-center text-xs font-semibold text-success"
                    to={`/treinos/sessao/${session.id}`}
                  >
                    <span className="truncate">{session.routineName} · ✓</span>
                  </Link>
                </p>
              ))}

              {!active && planned.length === 0 && completed.length === 0 && (
                <p className="text-xs leading-relaxed text-muted">
                  Nenhuma ficha planejada nesta data.
                </p>
              )}

              {error && <p role="alert" className="text-xs text-danger">{error}</p>}
            </div>
          </div>

          <div className="border-t border-white/10 pt-2">
            <Link
              className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary"
              to="/treinos"
            >
              Ver fichas
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </Card>

        <Card
          glass
          reveal
          className="flex min-w-0 flex-col justify-between gap-3 border-success/30 p-3.5"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-success/40 bg-success/15 text-success">
                <Activity size={17} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-success/90">
                Aeróbio
              </span>
            </div>

            <div>
              <h2 className="text-base font-semibold text-text">Cardio</h2>
              <p className="text-[11px] text-muted">Atividades do dia</p>
            </div>

            <div className="space-y-1">
              {cardio?.count > 0 ? (
                <>
                  <p className="text-xl font-bold leading-tight text-text tabular-nums">
                    {formatNumber(cardio.minutes)} <span className="text-xs font-medium text-muted">min</span>
                  </p>
                  <p className="text-xs text-muted tabular-nums">
                    {formatNumber(cardio.distanceKm)} km
                    {cardio.estimatedCount > 0 && ` · ≈ ${formatNumber(cardio.calories)} kcal`}
                  </p>
                  {cardio.estimatedCount < cardio.count && (
                    <p className="text-[11px] text-muted">
                      Est. em {cardio.estimatedCount}/{cardio.count} registros.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs leading-relaxed text-muted">
                  Nenhum cardio registrado nesta data.
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-white/10 pt-2">
            <Link
              className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-success"
              to={`/treinos/cardio?data=${date}`}
            >
              {cardio?.count > 0 ? 'Ver cardio' : 'Registrar cardio'}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>
      <Card glass reveal className="space-y-3 border-white/15">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/35 bg-primary/15 text-primary">
              <Scale size={17} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-text">Último peso</h2>
              {weight && <p className="text-xs text-muted">{formatDate(weight.date)}</p>}
            </div>
          </div>
          <p className="text-2xl font-bold text-text tabular-nums">{weight ? `${formatNumber(weight.weightKg)} kg` : '—'}</p>
        </div>
        {!weight && <p className="text-xs text-muted">Sem registros</p>}
        <div className="border-t border-white/10 pt-2">
          <Link className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary" to="/evolucao?registrar=1">
            Registrar peso
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </Card>
    </div>
  )
}
