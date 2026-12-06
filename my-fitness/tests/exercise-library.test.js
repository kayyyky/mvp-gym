import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { createDatabase } from '../src/db/database.js'
import { categories, findExercises } from '../src/features/workouts/exerciseCatalog.js'
import { createRoutine, routineForWeekday, saveWorkoutSet, startWorkoutSession, updateRoutine } from '../src/features/workouts/workoutService.js'
import { buildBackup, parseBackup } from '../src/services/backupService.js'

it('carrega os 311 exercícios musculares e 21 categorias (sem cardio), com busca sem acentos', () => {
  const all = findExercises('', '')
  expect(categories).toHaveLength(21)
  expect(categories.some(({ id }) => id === 'cardio')).toBe(false)
  expect(new Set(all.map(({ id }) => id)).size).toBe(311)
  expect(categories.reduce((sum, { count }) => sum + count, 0)).toBe(311)
  expect(findExercises('peito', 'FLEXAO')[0].categoryId).toBe('peito')
})

it('compartilha a mesma ficha entre dias e preserva a ficha já ocupada', async () => {
  const database = createDatabase(`shared-weekdays-${crypto.randomUUID()}`)
  try {
    const shared = await createRoutine({ name: 'Push', weekday: 1, weekdays: [1, 4] }, database)
    const separate = await createRoutine({ name: 'Pull', weekday: 2 }, database)
    expect(routineForWeekday(await database.routines.toArray(), 4)?.id).toBe(shared.id)
    await expect(updateRoutine(shared.id, { weekdays: [1, 2, 4] }, database)).rejects.toThrow('Terça-feira')
    await updateRoutine(shared.id, { name: 'Push atualizado', weekdays: [4, 0] }, database)
    const routines = await database.routines.toArray()
    expect(routineForWeekday(routines, 1)).toBeUndefined()
    expect(routineForWeekday(routines, 2)?.id).toBe(separate.id)
    expect(routineForWeekday(routines, 4)).toMatchObject({ id: shared.id, name: 'Push atualizado' })
    expect(routineForWeekday(routines, 7)?.id).toBe(shared.id)
  } finally {
    await database.delete()
  }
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
