import { db } from '../../db/database.js'
import { getCatalogExercise } from './exerciseCatalog.js'

export function parseTargetReps(targetReps) {
  if (Number.isSafeInteger(targetReps) && targetReps > 0) return targetReps
  const match = String(targetReps ?? '').match(/\d+/)
  if (!match) return null
  const parsed = Number(match[0])
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export function getSetProgress(plannedSets, sets, requestedLimit = 0) {
  const byNumber = new Map(sets.map((set) => [set.setNumber, set]))
  const limit = Math.max(plannedSets || 1, requestedLimit, ...byNumber.keys())
  let next = 1
  while (byNumber.get(next)?.completed) next += 1
  const completed = [...byNumber.values()].filter((set) => set.completed).length
  const previousSet = byNumber.get(next - 1) ?? null
  return {
    byNumber,
    limit,
    completed,
    next: next <= limit ? next : null,
    previousLoad: previousSet?.weightKg ?? null,
    previousReps: previousSet?.reps ?? null,
    previousDurationSeconds: previousSet?.durationSeconds ?? null,
    previousDistanceMeters: previousSet?.distanceMeters ?? null,
  }
}

/**
 * Decide o próximo exercício após concluir uma série:
 * - retorna `null` se o exercício atual ainda tiver séries pendentes;
 * - retorna o índice do próximo exercício com séries pendentes (procurando à frente e depois do início);
 * - retorna `-1` se todos os exercícios da sessão tiverem concluído todas as séries.
 */
export function findNextIncompleteExerciseIndex(exercises, allSets, currentIndex, extraRowsByExercise = {}) {
  if (!exercises?.length) return null
  const current = exercises[currentIndex]
  if (!current) return null

  const hasPending = (exercise) => {
    const exSets = allSets.filter((s) => s.sessionExerciseId === exercise.sessionExerciseId)
    return getSetProgress(exercise.targetSets || 1, exSets, extraRowsByExercise[exercise.sessionExerciseId] || 0).next !== null
  }

  if (hasPending(current)) return null

  for (let offset = 1; offset < exercises.length; offset += 1) {
    const idx = (currentIndex + offset) % exercises.length
    if (hasPending(exercises[idx])) return idx
  }

  return -1
}

export function summarizeWorkout(sessions, sets) {
  const exercises = new Map(sessions.flatMap((session) => (session.exercises ?? []).map((exercise) => [
    `${session.id}:${exercise.sessionExerciseId}`, exercise,
  ])))
  const completed = sets.filter((set) => set.completed && exercises.has(`${set.sessionId}:${set.sessionExerciseId}`))
  const primary = new Set()
  const secondary = new Set()
  const exerciseIds = new Set()
  const loads = []
  let reps = 0
  let volumeKg = 0
  for (const set of completed) {
    const exercise = exercises.get(`${set.sessionId}:${set.sessionExerciseId}`)
    const catalog = getCatalogExercise(exercise.exerciseId)
    exerciseIds.add(exercise.exerciseId ?? exercise.name ?? exercise.sessionExerciseId)
    const primaryMuscles = exercise.primaryMuscles?.length ? exercise.primaryMuscles : catalog?.primaryMuscles ?? [exercise.muscleGroup]
    for (const muscle of primaryMuscles) if (muscle) primary.add(muscle)
    for (const muscle of exercise.secondaryMuscles ?? catalog?.secondaryMuscles ?? []) if (muscle) secondary.add(muscle)
    reps += set.reps ?? 0
    if (Number.isFinite(set.weightKg)) {
      loads.push(set.weightKg)
      volumeKg += set.weightKg * (set.reps ?? 0)
    }
  }
  const elapsed = sessions.reduce((total, { startedAt, endedAt }) => total + Math.max(0, Date.parse(endedAt) - Date.parse(startedAt) || 0), 0)
  const sort = (values) => [...values].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  return {
    sessionCount: sessions.length,
    sets: completed.length,
    exerciseCount: exerciseIds.size,
    reps,
    averageLoadKg: loads.length ? loads.reduce((total, load) => total + load, 0) / loads.length : null,
    volumeKg,
    minutes: elapsed / 60_000,
    primary: sort(primary),
    secondary: sort([...secondary].filter((muscle) => !primary.has(muscle))),
  }
}

export function readWorkoutDay(date, database = db) {
  return database.transaction('r', [database.workoutSessions, database.workoutSets], async () => {
    const sessions = await database.workoutSessions.where('date').equals(date).filter((session) => session.status === 'completed').toArray()
    const sets = await database.workoutSets.where('sessionId').anyOf(sessions.map(({ id }) => id)).toArray()
    return summarizeWorkout(sessions, sets)
  })
}
