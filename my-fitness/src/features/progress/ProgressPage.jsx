import { useLiveQuery } from 'dexie-react-hooks'
import { Dumbbell, Flame, Pencil, Scale, Trash2, Trophy } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatedProgressBar, AnimatedProgressRing } from '../../components/ui/AnimatedProgress.jsx'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import ExpandableCard from '../../components/ui/ExpandableCard.jsx'
import Input from '../../components/ui/Input.jsx'
import { CardSkeleton } from '../../components/ui/Skeleton.jsx'
import SwipeActionRow from '../../components/ui/SwipeActionRow.jsx'
import { useToast } from '../../components/ui/toastContext.js'
import { formatDate, localDate } from '../../utils/date.js'
import { useInitialSkeleton } from '../../utils/useInitialSkeleton.js'
import { formatNumber } from '../../utils/validation.js'
import { computeProgressAnalytics, PROGRESS_PERIODS, readProgressSnapshot } from './progressAnalytics.js'
import { deleteWeightEntry, saveWeightEntry } from './weightService.js'

const WeightChart = lazy(() => import('./WeightChart.jsx'))

const CHART_MODES = {
  weight: { label: 'Peso', unit: 'kg', metricLabel: 'Peso corporal', emptyText: 'Registre pelo menos 2 pesagens neste período para visualizar a linha de evolução.' },
  load: { label: 'Carga', unit: 'kg', metricLabel: 'Carga máxima', emptyText: 'Conclua treinos com carga neste período para acompanhar sua evolução de carga.' },
  strength: { label: 'Força', unit: 'kg', metricLabel: 'Força (1RM est.)', emptyText: 'Conclua séries com carga e repetições neste período para acompanhar sua força estimada.' },
}

export default function ProgressPage() {
  const [params, setParams] = useSearchParams()
  const [entry, setEntry] = useState(() => params.has('registrar') ? {} : null)
  const [period, setPeriod] = useState('month')
  const [chartMode, setChartMode] = useState('weight')
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)
  const { showToast } = useToast()

  const snapshot = useLiveQuery(() => readProgressSnapshot(), [])
  const showSkeleton = useInitialSkeleton(snapshot !== undefined)
  const history = snapshot?.weights ?? []
  const analytics = computeProgressAnalytics({
    weights: history,
    sessions: snapshot?.sessions ?? [],
    sets: snapshot?.sets ?? [],
    period,
  })

  function close() {
    setEntry(null)
    if (params.has('registrar')) setParams({}, { replace: true })
  }

  async function submit(event) {
    event.preventDefault()
    const input = { ...Object.fromEntries(new FormData(event.currentTarget)), id: entry.id }
    setSaving(true)
    setMessage(null)
    try {
      try {
        await saveWeightEntry(input)
      } catch (error) {
        if (error.code !== 'WEIGHT_DATE_EXISTS') throw error
        if (!window.confirm('Substituir o registro de peso desta data?')) return
        await saveWeightEntry({ ...input, replace: true })
      }
      close()
      setMessage({ text: 'Peso salvo no aparelho.' })
      showToast({ message: 'Peso registrado com sucesso!', tone: 'success' })
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally {
      setSaving(false)
    }
  }

  async function remove(item) {
    try {
      await deleteWeightEntry(item.id)
      if (entry?.id === item.id) close()
      setMessage({ text: 'Registro excluído.' })
      showToast({
        message: `Peso de ${formatDate(item.date)} excluído.`,
        onUndo: () => saveWeightEntry({ date: item.date, weightKg: item.weightKg, notes: item.notes ?? '', replace: true }),
      })
    } catch (error) {
      setMessage({ text: error.message, error: true })
    }
  }

  const latest = history.at(-1)
  const firstWeight = history[0]
  const weightGoal = snapshot?.settings?.weightGoal
  const hasWeightGoal = Number.isFinite(weightGoal) && weightGoal > 0 && latest != null
  let weightGoalPercent = 0
  if (hasWeightGoal) {
    const remaining = Math.abs(weightGoal - latest.weightKg)
    if (remaining === 0) {
      weightGoalPercent = 100
    } else if (firstWeight && firstWeight.weightKg !== weightGoal) {
      const total = Math.abs(weightGoal - firstWeight.weightKg)
      const movedRightDirection = (weightGoal - firstWeight.weightKg) * (latest.weightKg - firstWeight.weightKg) >= 0
      const reachedBeyond = (weightGoal - firstWeight.weightKg) * (latest.weightKg - weightGoal) >= 0
      weightGoalPercent = reachedBeyond
        ? 100
        : movedRightDirection
          ? Math.max(0, Math.min(100, ((total - remaining) / total) * 100))
          : 0
    } else {
      weightGoalPercent = Math.max(0, Math.min(100, (1 - remaining / Math.max(weightGoal, latest.weightKg)) * 100))
    }
  }
  const activeChart = CHART_MODES[chartMode]
  const chartData = chartMode === 'weight'
    ? analytics.weightSeries
    : chartMode === 'load'
      ? analytics.loadSeries
      : analytics.strengthSeries

  const deltaLabel = analytics.weightDeltaKg == null
    ? '—'
    : `${analytics.weightDeltaKg > 0 ? '+' : ''}${formatNumber(analytics.weightDeltaKg)} kg`

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">Evolução</h1>

      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Período de evolução">
        {Object.entries(PROGRESS_PERIODS).map(([key, item]) => (
          <button
            key={key}
            type="button"
            aria-pressed={period === key}
            onClick={() => setPeriod(key)}
            className="royal-choice royal-pressable px-2 py-2 text-xs font-semibold"
          >
            {item.label}
          </button>
        ))}
      </div>

      {showSkeleton ? (
        <CardSkeleton rows={4} label="Carregando métricas de evolução…" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5" aria-label="Resumo de métricas">
            <Card className="grid gap-1.5 p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <Dumbbell size={14} className="text-primary" aria-hidden="true" />
                Sessões
              </span>
              <strong className="text-xl font-bold text-text tabular-nums">
                {analytics.sessionCount}
              </strong>
              <span className="text-[11px] text-muted">
                {analytics.sessionCount === 1 ? 'treino concluído' : 'treinos concluídos'}
              </span>
              {analytics.allTimeSessionCount > 0 && (
                <AnimatedProgressBar
                  value={analytics.sessionCount}
                  max={analytics.allTimeSessionCount}
                  tone="primary"
                  heightClass="h-1.5"
                  label="Proporção de sessões no período"
                />
              )}
            </Card>

            <Card className="grid gap-1.5 p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <Trophy size={14} className="text-primary" aria-hidden="true" />
                Recorde carga
              </span>
              <strong className="text-xl font-bold text-primary tabular-nums">
                {analytics.prLoadKg != null ? `${formatNumber(analytics.prLoadKg)} kg` : '—'}
              </strong>
              <span className="truncate text-[11px] text-muted">
                {analytics.prExerciseName ?? 'Sem cargas registradas'}
              </span>
              {analytics.allTimePrLoadKg > 0 && (
                <AnimatedProgressBar
                  value={analytics.prLoadKg ?? 0}
                  max={analytics.allTimePrLoadKg}
                  tone={analytics.prLoadKg >= analytics.allTimePrLoadKg ? 'success' : 'primary'}
                  heightClass="h-1.5"
                  label="Recorde de carga no período"
                />
              )}
            </Card>

            <Card className="grid gap-1.5 p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <Scale size={14} className="text-primary" aria-hidden="true" />
                Variação peso
              </span>
              <strong
                className={`text-xl font-bold tabular-nums ${
                  analytics.weightDeltaKg == null
                    ? 'text-text'
                    : analytics.weightDeltaKg > 0
                      ? 'text-primary'
                      : analytics.weightDeltaKg < 0
                        ? 'text-success'
                        : 'text-text'
                }`}
              >
                {deltaLabel}
              </strong>
              <span className="text-[11px] text-muted">
                no período ({PROGRESS_PERIODS[period].label.toLowerCase()})
              </span>
            </Card>

            <Card className="grid gap-1.5 p-3.5">
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <Flame size={14} className="text-primary" aria-hidden="true" />
                Força (1RM)
              </span>
              <strong className="text-xl font-bold text-text tabular-nums">
                {analytics.peakStrengthKg != null ? `${formatNumber(analytics.peakStrengthKg)} kg` : '—'}
              </strong>
              <span className="text-[11px] text-muted tabular-nums">
                Vol.: {formatNumber(analytics.totalVolumeKg)} kg
              </span>
              {analytics.allTimePeakStrengthKg > 0 && (
                <AnimatedProgressBar
                  value={analytics.peakStrengthKg ?? 0}
                  max={analytics.allTimePeakStrengthKg}
                  tone={analytics.peakStrengthKg >= analytics.allTimePeakStrengthKg ? 'success' : 'purple'}
                  heightClass="h-1.5"
                  label="Força estimada no período"
                />
              )}
            </Card>
          </div>

          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Gráficos de evolução</h2>
              <div className="flex gap-1.5" role="group" aria-label="Tipo de gráfico">
                {Object.entries(CHART_MODES).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={chartMode === key}
                    onClick={() => setChartMode(key)}
                    className="royal-choice royal-pressable px-3 py-1.5 text-xs font-semibold"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {chartData.length >= 2 ? (
              <Suspense fallback={<CardSkeleton rows={3} label="Carregando gráfico…" />}>
                <WeightChart
                  data={chartData}
                  metricLabel={activeChart.metricLabel}
                  unit={activeChart.unit}
                  ariaLabel={`Gráfico de ${activeChart.metricLabel.toLowerCase()} no período ${PROGRESS_PERIODS[period].label.toLowerCase()}.`}
                />
              </Suspense>
            ) : (
              <p className="rounded-control border border-border bg-surface-elevated p-3 text-sm text-muted">
                {activeChart.emptyText}
              </p>
            )}
          </Card>
        </>
      )}

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Último peso</h2>
            <p className="mt-1 text-2xl tabular-nums">{latest ? `${formatNumber(latest.weightKg)} kg` : 'Sem registros'}</p>
            {hasWeightGoal && (
              <p className="text-xs text-muted tabular-nums">
                Meta: {formatNumber(weightGoal)} kg · faltam {formatNumber(Math.abs(weightGoal - latest.weightKg))} kg
              </p>
            )}
          </div>
          {hasWeightGoal && (
            <AnimatedProgressRing
              value={weightGoalPercent}
              max={100}
              viewBoxSize={64}
              radius={27}
              strokeWidth={4.5}
              tone={weightGoalPercent >= 100 ? 'success' : 'primary'}
              nativeProgressLabel="Progresso da meta de peso"
              className={`size-16 text-xs font-semibold tabular-nums ${weightGoalPercent >= 100 ? 'text-success' : 'text-primary'}`}
            >
              <span className="relative z-10" aria-hidden="true">{Math.round(weightGoalPercent)}%</span>
            </AnimatedProgressRing>
          )}
        </div>
        {entry ? (
          <form key={entry.id ?? 'new'} onSubmit={submit} className="grid gap-3">
            <Input type="date" name="date" label="Data" defaultValue={entry.date ?? localDate()} required />
            <Input name="weightKg" label="Peso (kg)" inputMode="decimal" defaultValue={entry.weightKg ?? ''} required />
            <Input name="notes" label="Observações" defaultValue={entry.notes ?? ''} />
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>Salvar peso</Button>
              <Button tone="secondary" onClick={close} disabled={saving}>Cancelar</Button>
            </div>
          </form>
        ) : <Button onClick={() => setEntry({})}>Registrar peso</Button>}
        {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-danger' : 'text-success'}>{message.text}</p>}
      </Card>

      {history.length > 0 && (
        <ExpandableCard
          title="Histórico de pesagens"
          subtitle={`${history.length} ${history.length === 1 ? 'registro' : 'registros'}`}
        >
          <ul className="grid gap-2">
            {[...history].reverse().map((item) => (
              <li key={item.id}>
                <SwipeActionRow
                  rounded="rounded-2xl"
                  actions={[
                    {
                      label: 'Editar',
                      icon: <Pencil size={15} aria-hidden="true" />,
                      onClick: () => setEntry(item),
                    },
                    {
                      label: 'Excluir',
                      tone: 'danger',
                      icon: <Trash2 size={15} aria-hidden="true" />,
                      onClick: () => void remove(item),
                    },
                  ]}
                >
                  <div className="rounded-2xl border border-border/80 bg-surface-elevated px-3.5 py-2.5 pr-5">
                    <p className="font-medium text-text tabular-nums">{formatDate(item.date)} · {formatNumber(item.weightKg)} kg</p>
                    {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                  </div>
                </SwipeActionRow>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted">← Deslize um registro para editar ou excluir</p>
        </ExpandableCard>
      )}
    </div>
  )
}
