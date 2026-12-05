import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { createDatabase } from '../src/db/database.js'
import { categories, findExercises } from '../src/features/workouts/exerciseCatalog.js'
import { createRoutine, saveWorkoutSet, startWorkoutSession, updateRoutine } from '../src/features/workouts/workoutService.js'
import { buildBackup, parseBackup } from '../src/services/backupService.js'

it('carrega os 323 IDs e 22 categorias, com busca por nome sem acentos', () => {
  const all = findExercises('', '')
  expect(categories).toHaveLength(22)
  expect(new Set(all.map(({ id }) => id)).size).toBe(323)
  expect(categories.reduce((sum, { count }) => sum + count, 0)).toBe(323)
  expect(findExercises('peito', 'FLEXAO')[0].categoryId).toBe('peito')
})

it('salva dias independentes, rejeita dia duplicado e mantém a sessão e o backup válidos', async () => {
  const database = createDatabase(`library-${crypto.randomUUID()}`)
  const item = { exerciseId: 'prancha-frontal', targetSets: 2, trackingMode: 'duration', targetDurationSeconds: 30 }
  try {
    const mixed = ['supino-reto-com-barra', 'elevacao-lateral-com-halteres', 'triceps-na-polia-com-corda']
      .map((exerciseId) => ({ exerciseId, targetSets: 3, targetReps: 10 }))
    const monday = await createRoutine({ weekday: 1, exercises: [item, ...mixed] }, database)
    const tuesday = await createRoutine({ weekday: 2, exercises: [mixed[1]] }, database)
    expect(monday.weekdays).toEqual([1])
    expect(tuesday.weekdays).toEqual([2])
    database.close()
    await database.open()
    expect((await database.routines.get(monday.id)).exercises.map(({ exerciseId }) => exerciseId)).toEqual([item.exerciseId, ...mixed.map(({ exerciseId }) => exerciseId)])
    await expect(createRoutine({ weekday: 1, exercises: [item] }, database)).rejects.toThrow()
    const session = await startWorkoutSession(monday.id, database)
    const set = { sessionId: session.id, exerciseId: item.exerciseId, sessionExerciseId: session.exercises[0].sessionExerciseId, setNumber: 1 }
    await expect(saveWorkoutSet({ ...set, durationSeconds: 0 }, database)).rejects.toThrow()
    expect(await saveWorkoutSet({ ...set, durationSeconds: 31 }, database)).toMatchObject({ durationSeconds: 31, reps: null })
    await updateRoutine(monday.id, { exercises: [{ ...item, targetDurationSeconds: 45 }] }, database)
    const backup = parseBackup(JSON.stringify(await buildBackup(database)))
    expect(backup.data.workoutSessions[0].exercises[0].targetDurationSeconds).toBe(30)
  } finally {
    await database.delete()
  }
})
