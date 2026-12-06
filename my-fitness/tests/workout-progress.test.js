import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { createDatabase } from '../src/db/database.js'
import { buildBackup, parseBackup, restoreBackup } from '../src/services/backupService.js'
import { calculateCardio, saveCardio, listCardio } from '../src/features/workouts/cardioService.js'
import { findNextIncompleteExerciseIndex, getSetProgress, parseTargetReps, summarizeWorkout } from '../src/features/workouts/workoutSummary.js'

it('avança uma série por vez, reaproveita a última carga e retoma uma lacuna', () => {
  expect(getSetProgress(3, [])).toMatchObject({ completed: 0, next: 1 })
  const first = { setNumber: 1, completed: true, weightKg: 25, reps: 10 }
  expect(getSetProgress(3, [first])).toMatchObject({ completed: 1, next: 2, previousLoad: 25, previousReps: 10 })
  expect(parseTargetReps(12)).toBe(12)
  expect(parseTargetReps('8-10')).toBe(8)
  expect(parseTargetReps('10 a 12')).toBe(10)
  expect(parseTargetReps('')).toBeNull()
  expect(getSetProgress(3, [{ ...first, setNumber: 3 }])).toMatchObject({ completed: 1, next: 1, previousLoad: null })
  expect(getSetProgress(2, [first, { ...first, setNumber: 2 }]).next).toBeNull()
})

it('avança automaticamente para o próximo exercício pendente até concluir o treino', () => {
  const exercises = [
    { sessionExerciseId: 'ex-1', targetSets: 2 },
    { sessionExerciseId: 'ex-2', targetSets: 2 },
    { sessionExerciseId: 'ex-3', targetSets: 1 },
  ]
  // Ainda falta a série 2 de ex-1 -> fica no mesmo exercício
  expect(findNextIncompleteExerciseIndex(exercises, [
    { sessionExerciseId: 'ex-1', setNumber: 1, completed: true },
  ], 0)).toBeNull()

  // Concluiu ex-1 -> joga para ex-2 (índice 1)
  expect(findNextIncompleteExerciseIndex(exercises, [
    { sessionExerciseId: 'ex-1', setNumber: 1, completed: true },
    { sessionExerciseId: 'ex-1', setNumber: 2, completed: true },
  ], 0)).toBe(1)

  // Se pulou ex-1 e concluiu ex-3 -> volta para ex-1 (índice 0)
  expect(findNextIncompleteExerciseIndex(exercises, [
    { sessionExerciseId: 'ex-3', setNumber: 1, completed: true },
  ], 2)).toBe(0)

  // Todos os exercícios concluídos -> retorna -1 para finalizar o treino
  expect(findNextIncompleteExerciseIndex(exercises, [
    { sessionExerciseId: 'ex-1', setNumber: 1, completed: true },
    { sessionExerciseId: 'ex-1', setNumber: 2, completed: true },
    { sessionExerciseId: 'ex-2', setNumber: 1, completed: true },
    { sessionExerciseId: 'ex-2', setNumber: 2, completed: true },
    { sessionExerciseId: 'ex-3', setNumber: 1, completed: true },
  ], 2)).toBe(-1)
})

it('resume só séries feitas, calcula carga média e separa músculos primários e auxiliares', () => {
  const sessions = [{ id: 's', startedAt: '2026-12-05T11:00:00Z', endedAt: '2026-12-05T11:30:00Z', exercises: [{ sessionExerciseId: 'e', exerciseId: 'supino-reto-com-barra', primaryMuscles: ['Peitoral maior'], secondaryMuscles: ['Tríceps braquial'] }, { sessionExerciseId: 'f', muscleGroup: 'Costas' }] }]
  const sets = [{ sessionId: 's', sessionExerciseId: 'e', completed: true, weightKg: 20, reps: 10 }, { sessionId: 's', sessionExerciseId: 'e', completed: true, weightKg: 30, reps: 8 }, { sessionId: 's', sessionExerciseId: 'f', completed: false, weightKg: 100, reps: 3 }]
  expect(summarizeWorkout(sessions, sets)).toMatchObject({ sets: 2, exerciseCount: 1, reps: 18, averageLoadKg: 25, volumeKg: 440, minutes: 30, primary: ['Peitoral maior'], secondary: ['Tríceps braquial'] })
})

it('calcula distância e calorias ativas, e preserva o cardio ao restaurar backup', async () => {
  expect(calculateCardio({ kind: 'walk', minutes: '30', speedKmh: '5,0', weightKg: '80' })).toMatchObject({ distanceKm: 2.5, activeCalories: 112 })
  expect(calculateCardio({ kind: 'pular-corda', minutes: '20', speedKmh: '', weightKg: '75' })).toMatchObject({ speedKmh: null, distanceKm: 0, activeCalories: 270 })
  expect(calculateCardio({ kind: 'run', minutes: 15, speedKmh: 8, weightKg: '' }).activeCalories).toBeNull()
  expect(calculateCardio({ kind: 'run', minutes: 15, speedKmh: 30, weightKg: 80 }).activeCalories).toBeNull()
  expect(() => calculateCardio({ kind: 'run', minutes: 0, speedKmh: 8 })).toThrow()
  const database = createDatabase(`cardio-${crypto.randomUUID()}`)
  try {
    await database.weightEntries.bulkAdd([{ id: 'w1', date: '2026-12-04', weightKg: 80 }, { id: 'w2', date: '2026-12-06', weightKg: 82 }])
    const saved = await saveCardio({ date: '2026-12-05', kind: 'walk', minutes: 30, speedKmh: 5 }, database)
    expect(saved.weightKg).toBe(80)
    const backup = parseBackup(JSON.stringify(await buildBackup(database)))
    await database.cardioEntries.clear()
    await restoreBackup(backup, database)
    expect(await listCardio(saved.date, database)).toEqual([saved])
    delete backup.data.cardioEntries
    await restoreBackup({ ...backup, schemaVersion: 1 }, database)
    expect(await listCardio(saved.date, database)).toEqual([])
  } finally { await database.delete() }
})

it('abre um banco da versão anterior e mantém a pesagem ao adicionar cardio', async () => {
  const name = `migration-${crypto.randomUUID()}`
  const oldDatabase = new Dexie(name)
  oldDatabase.version(1).stores({ weightEntries: 'id, &date' })
  await oldDatabase.table('weightEntries').add({ id: 'weight', date: '2026-12-05', weightKg: 77 })
  oldDatabase.close()
  const database = createDatabase(name)
  try {
    expect(await database.weightEntries.get('weight')).toMatchObject({ weightKg: 77 })
    expect(await database.cardioEntries.count()).toBe(0)
  } finally { await database.delete() }
})
