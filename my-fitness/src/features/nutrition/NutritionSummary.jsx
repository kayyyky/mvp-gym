import { Droplets, Utensils } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { AnimatedProgressBar, AnimatedProgressRing } from '../../components/ui/AnimatedProgress.jsx'
import Card from '../../components/ui/Card.jsx'
import { useToast } from '../../components/ui/toastContext.js'
import { GOAL_OBJECTIVES } from '../../utils/tmb.js'
import { formatNumber } from '../../utils/validation.js'

const macros = [
  ['Proteínas', 'proteinG', 'proteinGoal', 'primary'],
  ['Carboidratos', 'carbsG', 'carbsGoal', 'purple'],
  ['Gorduras', 'fatG', 'fatGoal', 'warning'],
]

export default function NutritionSummary({ title, totals, goals }) {
  const { showSuccess } = useToast()
  const calorieGoal = goals?.calorieGoal
  const hasGoal = calorieGoal > 0
  const progress = hasGoal ? Math.min(100, (totals.calories / calorieGoal) * 100) : 0
  const objectiveLabel = goals?.goalType ? GOAL_OBJECTIVES[goals.goalType]?.label : null
  const waterGoalMl = goals?.waterGoalMl

  const configuredMacros = macros.filter(([, , goalKey]) => goals?.[goalKey] > 0)
  const macrosMet = configuredMacros.length > 0 && configuredMacros.every(([, totalKey, goalKey]) => totals[totalKey] >= goals[goalKey])
  const caloriesMet = hasGoal && totals.calories >= calorieGoal

  const prevMetRef = useRef({ calories: caloriesMet, macros: macrosMet, initialized: false })

  useEffect(() => {
    const prev = prevMetRef.current
    if (!prev.initialized) {
      prevMetRef.current = { calories: caloriesMet, macros: macrosMet, initialized: true }
      return
    }
    if (macrosMet && !prev.macros) {
      showSuccess({ title: 'Macros completos!', subtitle: 'Todas as metas de macronutrientes atingidas' })
    } else if (caloriesMet && !prev.calories) {
      showSuccess({ title: 'Meta calórica atingida!', subtitle: `${formatNumber(calorieGoal)} kcal concluídas hoje` })
    }
    prevMetRef.current = { calories: caloriesMet, macros: macrosMet, initialized: true }
  }, [caloriesMet, macrosMet, calorieGoal, showSuccess])

  return (
    <Card glass reveal className="space-y-4 border-primary/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/15 text-primary">
            <Utensils size={17} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold text-text">{title}</h2>
        </div>
        {objectiveLabel && (
          <span className="rounded-full border border-primary/40 bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
            {objectiveLabel}
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        {hasGoal && (
          <AnimatedProgressRing
            value={totals.calories}
            max={calorieGoal}
            viewBoxSize={64}
            radius={27}
            strokeWidth={4.5}
            tone={totals.calories > calorieGoal ? 'warning' : caloriesMet ? 'success' : 'primary'}
            nativeProgressLabel="Progresso da meta calórica"
            className={`size-16 text-xs font-semibold tabular-nums ${
              totals.calories > calorieGoal
                ? 'text-warning'
                : caloriesMet
                  ? 'text-success'
                  : 'text-primary'
            }`}
          >
            <span className="relative z-10" aria-hidden="true">{Math.round(progress)}%</span>
          </AnimatedProgressRing>
        )}
        <p className="tabular-nums"><strong className="block text-3xl leading-none text-text">{formatNumber(totals.calories)}</strong><span className="text-sm text-muted">{hasGoal ? `de ${formatNumber(calorieGoal)} kcal` : 'kcal'}</span></p>
      </div>
      {hasGoal && totals.calories > calorieGoal && <p className="text-sm text-warning">{formatNumber(totals.calories - calorieGoal)} kcal acima da meta</p>}
      <dl className="grid grid-cols-3 gap-2.5 border-t border-border pt-3 text-sm">
        {macros.map(([label, totalKey, goalKey, defaultTone]) => {
          const macroGoal = goals?.[goalKey]
          const hasMacroGoal = macroGoal > 0
          const macroMet = hasMacroGoal && totals[totalKey] >= macroGoal
          return (
            <div key={totalKey} className="min-w-0 space-y-1.5 wrap-break-word">
              <div>
                <dt className="text-muted">{label}</dt>
                <dd className="tabular-nums">{formatNumber(totals[totalKey])}{hasMacroGoal && ` / ${formatNumber(macroGoal)}`} g</dd>
              </div>
              {hasMacroGoal && (
                <AnimatedProgressBar
                  value={totals[totalKey]}
                  max={macroGoal}
                  tone={macroMet ? 'success' : defaultTone}
                  heightClass="h-1.5"
                  label={`Progresso de ${label.toLowerCase()}`}
                />
              )}
              {totals.incomplete[totalKey] && <dd className="text-xs text-warning">Total parcial</dd>}
            </div>
          )
        })}
      </dl>
      {waterGoalMl > 0 && (
        <p className="flex items-center gap-1.5 border-t border-border pt-3 text-sm text-muted tabular-nums">
          <Droplets size={16} strokeWidth={1.85} className="shrink-0 text-primary" aria-hidden="true" />
          <span>Meta de água: <strong className="text-text">{formatNumber(waterGoalMl / 1000)} L</strong> ({formatNumber(waterGoalMl)} ml)</span>
        </p>
      )}
    </Card>
  )
}
