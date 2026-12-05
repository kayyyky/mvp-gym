import Card from '../../components/ui/Card.jsx'
import { formatNumber } from '../../utils/validation.js'

const macros = [
  ['Proteínas', 'proteinG', 'proteinGoal'],
  ['Carboidratos', 'carbsG', 'carbsGoal'],
  ['Gorduras', 'fatG', 'fatGoal'],
]

export default function NutritionSummary({ title, totals, goals }) {
  const calorieGoal = goals?.calorieGoal
  const hasGoal = calorieGoal > 0
  const progress = hasGoal ? Math.min(100, (totals.calories / calorieGoal) * 100) : 0
  return (
    <Card className="space-y-4">
      <h2 className="font-semibold">{title}</h2>
      <div className="flex items-center gap-4">
        {hasGoal && (
          <div className="relative grid size-16 shrink-0 place-items-center text-xs font-semibold tabular-nums text-primary">
            <progress className="sr-only" aria-label="Progresso da meta calórica" value={Math.min(totals.calories, calorieGoal)} max={calorieGoal} />
            <svg className="absolute inset-0 size-full -rotate-90" aria-hidden="true" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="27" stroke="var(--color-border)" strokeWidth="4" />
              {progress > 0 && <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="4" pathLength="100" strokeDasharray={`${progress} 100`} strokeLinecap="round" />}
            </svg>
            <span aria-hidden="true">{Math.round(progress)}%</span>
          </div>
        )}
        <p className="tabular-nums"><strong className="block text-3xl leading-none text-text">{formatNumber(totals.calories)}</strong><span className="text-sm text-muted">{hasGoal ? `de ${formatNumber(calorieGoal)} kcal` : 'kcal'}</span></p>
      </div>
      {hasGoal && totals.calories > calorieGoal && <p className="text-sm text-warning">{formatNumber(totals.calories - calorieGoal)} kcal acima da meta</p>}
      <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-sm">
        {macros.map(([label, totalKey, goalKey]) => (
          <div key={totalKey} className="min-w-0 wrap-break-word">
            <dt className="text-muted">{label}</dt>
            <dd className="tabular-nums">{formatNumber(totals[totalKey])}{goals?.[goalKey] > 0 && ` / ${formatNumber(goals[goalKey])}`} g</dd>
            {totals.incomplete[totalKey] && <dd className="text-xs text-warning">Total parcial</dd>}
          </div>
        ))}
      </dl>
    </Card>
  )
}
