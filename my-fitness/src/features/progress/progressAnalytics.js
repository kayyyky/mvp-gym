import { db } from '../../db/database.js'
import { SETTINGS_ID } from '../../db/seed.js'
import { localDate } from '../../utils/date.js'

export const PROGRESS_PERIODS = {
  day: { label: 'Dia', days: 1 },
  week: { label: 'Semana', days: 7 },
  month: { label: 'Mês', days: 30 },
  year: { label: 'Ano', days: 365 },
}

export function cutoffDateForPeriod(period = 'month', referenceDate = localDate()) {
  const days = PROGRESS_PERIODS[period]?.days ?? 30
  if (days <= 1) return referenceDate
  const [year, month, day] = referenceDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() - (days - 1))
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Estima 1RM pela fórmula de Epley: peso * (1 + reps / 30).
 */
export function estimateOneRepMax(weightKg, reps) {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return null
  const validReps = Number.isFinite(reps) && reps > 0 ? reps : 1
  if (validReps === 1) return Math.round(weightKg * 10) / 10
  return Math.round(weightKg * (1 + validReps / 30) * 10) / 10
}

export function computeProgressAnalytics({
  weights = [],
  sessions = [],
  sets = [],
  period = 'month',
  referenceDate = localDate(),
}) {
  const cutoff = cutoffDateForPeriod(period, referenceDate)

  const periodWeights = [...weights]
    .filter((entry) => entry.date >= cutoff && entry.date <= referenceDate)
    .sort((a, b) => a.date.localeCompare(b.date))

  const completedSessions = sessions
    .filter((session) => session.status === 'completed' && session.date >= cutoff && session.date <= referenceDate)
    .sort((a, b) => a.date.localeCompare(b.date))

  const sessionMap = new Map(completedSessions.map((session) => [session.id, session]))
  const exerciseNameByKey = new Map()
  for (const session of completedSessions) {
    for (const ex of session.exercises ?? []) {
      exerciseNameByKey.set(`${session.id}:${ex.sessionExerciseId}`, ex.name)
    }
  }

  let prLoadKg = null
  let prExerciseName = null
  let peakStrengthKg = null
  let totalVolumeKg = 0

  const maxLoadByDate = new Map()
  const maxStrengthByDate = new Map()

  for (const set of sets) {
    if (!set.completed) continue
    const session = sessionMap.get(set.sessionId)
    if (!session) continue
    const load = set.weightKg
    if (!Number.isFinite(load) || load <= 0) continue

    const reps = Number.isFinite(set.reps) && set.reps > 0 ? set.reps : 1
    totalVolumeKg += load * reps

    if (prLoadKg === null || load > prLoadKg) {
      prLoadKg = load
      prExerciseName = exerciseNameByKey.get(`${set.sessionId}:${set.sessionExerciseId}`) ?? null
    }

    const prevDayLoad = maxLoadByDate.get(session.date) ?? 0
    if (load > prevDayLoad) maxLoadByDate.set(session.date, load)

    const est1Rm = estimateOneRepMax(load, reps)
    if (est1Rm !== null) {
      if (peakStrengthKg === null || est1Rm > peakStrengthKg) peakStrengthKg = est1Rm
      const prevDayStrength = maxStrengthByDate.get(session.date) ?? 0
      if (est1Rm > prevDayStrength) maxStrengthByDate.set(session.date, est1Rm)
    }
  }

  const weightDeltaKg = periodWeights.length >= 2
    ? Math.round((periodWeights.at(-1).weightKg - periodWeights[0].weightKg) * 10) / 10
    : null

  const weightSeries = periodWeights.map((item) => ({ date: item.date, value: item.weightKg }))
  const loadSeries = [...maxLoadByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }))
  const strengthSeries = [...maxStrengthByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }))

  const allCompletedSessions = sessions.filter((session) => session.status === 'completed')
  const allCompletedSessionIds = new Set(allCompletedSessions.map((session) => session.id))
  let allTimePrLoadKg = null
  let allTimePeakStrengthKg = null
  for (const set of sets) {
    if (!set.completed || !allCompletedSessionIds.has(set.sessionId)) continue
    const load = set.weightKg
    if (!Number.isFinite(load) || load <= 0) continue
    if (allTimePrLoadKg === null || load > allTimePrLoadKg) allTimePrLoadKg = load
    const reps = Number.isFinite(set.reps) && set.reps > 0 ? set.reps : 1
    const est1Rm = estimateOneRepMax(load, reps)
    if (est1Rm !== null && (allTimePeakStrengthKg === null || est1Rm > allTimePeakStrengthKg)) {
      allTimePeakStrengthKg = est1Rm
    }
  }

  return {
    period,
    cutoff,
    sessionCount: completedSessions.length,
    allTimeSessionCount: allCompletedSessions.length,
    prLoadKg,
    allTimePrLoadKg,
    prExerciseName,
    peakStrengthKg,
    allTimePeakStrengthKg,
    totalVolumeKg: Math.round(totalVolumeKg),
    weightDeltaKg,
    latestWeightKg: periodWeights.at(-1)?.weightKg ?? null,
    weightSeries,
    loadSeries,
    strengthSeries,
  }
}

export function readProgressSnapshot(database = db) {
  return database.transaction('r', [database.weightEntries, database.workoutSessions, database.workoutSets, database.settings], async () => {
    const [weights, sessions, sets, settings] = await Promise.all([
      database.weightEntries.orderBy('date').toArray(),
      database.workoutSessions.toArray(),
      database.workoutSets.toArray(),
      database.settings.get(SETTINGS_ID),
    ])
    return { weights, sessions, sets, settings }
  })
}
