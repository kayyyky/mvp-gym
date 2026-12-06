import { version as appVersion } from '../../package.json'
import { db } from '../db/database.js'
import { initializeSettings, SETTINGS_ID } from '../db/seed.js'
import { meals, units } from '../features/nutrition/nutritionService.js'
import { goalLabels } from '../features/settings/settingsService.js'
import { ACTIVITY_LEVELS, GOAL_OBJECTIVES, SEX_OPTIONS } from '../utils/tmb.js'
import { isLocalDate } from '../utils/date.js'
import { getCatalogExercise } from '../features/workouts/exerciseCatalog.js'
import { CARDIO_TYPES, TRACKING_MODES, trackingFields } from '../features/workouts/tracking.js'

export const MAX_BACKUP_SIZE = 10 * 1024 * 1024
const format = 'my-fitness-backup'
const schemaVersion = 2

const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const string = (value) => typeof value === 'string'
const nonempty = (value) => string(value) && value.trim().length > 0
const nonnegative = (value) => Number.isFinite(value) && value >= 0
const positive = (value) => Number.isFinite(value) && value > 0
const positiveInt = (value) => Number.isSafeInteger(value) && value > 0
const optional = (check) => (value) => value == null || check(value)
const timestamp = (value) => string(value) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value) && Number.isFinite(Date.parse(value))

const validate = {
  exercises: (row) => nonempty(row.name) && string(row.muscleGroup) && string(row.equipment) && typeof row.archived === 'boolean',
  routines: (row) => nonempty(row.name) && typeof row.archived === 'boolean' && Array.isArray(row.exercises) && Array.isArray(row.weekdays)
    && row.weekdays.every((day) => Number.isInteger(day) && day >= 0 && day <= 6),
  workoutSessions: (row) => nonempty(row.routineId) && nonempty(row.routineName) && isLocalDate(row.date) && timestamp(row.startedAt)
    && ['active', 'completed', 'cancelled'].includes(row.status) && Array.isArray(row.exercises)
    && (row.status === 'active' ? row.endedAt === null : timestamp(row.endedAt) && row.endedAt >= row.startedAt),
  workoutSets: (row) => nonempty(row.sessionId) && nonempty(row.sessionExerciseId) && nonempty(row.exerciseId) && positiveInt(row.setNumber)
    && optional(nonnegative)(row.weightKg) && typeof row.completed === 'boolean',
  foodEntries: (row) => isLocalDate(row.date) && Object.hasOwn(meals, row.mealType) && Object.hasOwn(units, row.unit)
    && nonempty(row.name) && positive(row.quantity) && nonnegative(row.calories) && timestamp(row.createdAt)
    && ['proteinG', 'carbsG', 'fatG'].every((key) => optional(nonnegative)(row[key])),
  weightEntries: (row) => isLocalDate(row.date) && positive(row.weightKg) && optional(string)(row.notes),
  cardioEntries: (row) => isLocalDate(row.date) && timestamp(row.createdAt) && Object.hasOwn(CARDIO_TYPES, row.kind)
    && positive(row.minutes) && optional(positive)(row.speedKmh) && nonnegative(row.distanceKm)
    && optional(positive)(row.weightKg) && optional(nonnegative)(row.activeCalories),
  settings: (row) => row.id === SETTINGS_ID && timestamp(row.updatedAt)
    && Object.keys(goalLabels).every((key) => optional(positive)(row[key]))
    && optional((value) => Object.hasOwn(SEX_OPTIONS, value))(row.sex)
    && optional((value) => Object.hasOwn(ACTIVITY_LEVELS, value))(row.activityLevel)
    && optional((value) => Object.hasOwn(GOAL_OBJECTIVES, value))(row.goalType)
    && optional(positiveInt)(row.ageYears)
    && optional(positive)(row.heightCm)
    && optional(positive)(row.currentWeightKg)
    && optional(positive)(row.tmbKcal)
    && optional(positive)(row.tdeeKcal),
}

const tableNames = Object.keys(validate)

function indexBy(rows, key, label) {
  const index = new Map()
  for (const row of rows) {
    const value = key(row)
    if (index.has(value)) throw new Error(`O backup contém registros repetidos em ${label}.`)
    index.set(value, row)
  }
  return index
}

function checkTargets(item) {
  if (!object(item) || !Object.hasOwn(TRACKING_MODES, item.trackingMode ?? 'reps-load')) return false
  const fields = trackingFields(item.trackingMode)
  return nonempty(item.exerciseId) && positiveInt(item.targetSets)
    && (!fields.reps || nonempty(item.targetReps) || positiveInt(item.targetReps))
    && (!fields.duration || positiveInt(item.targetDurationSeconds))
    && (!fields.distance || positive(item.targetDistanceMeters))
    && optional(nonnegative)(item.referenceWeightKg) && optional(nonnegative)(item.restSeconds)
}

export function validateBackup(backup) {
  if (!object(backup) || backup.format !== format || ![1, schemaVersion].includes(backup.schemaVersion)) {
    throw new Error('Formato ou versão de backup incompatível.')
  }
  if (!nonempty(backup.appVersion) || !timestamp(backup.exportedAt) || !object(backup.data)) {
    throw new Error('O backup está incompleto.')
  }
  if (backup.schemaVersion === 1 && Object.hasOwn(backup.data, 'cardioEntries')) {
    throw new Error('A versão informada não corresponde aos registros de cardio do backup.')
  }
  const data = backup.schemaVersion === 1 ? { ...backup.data, cardioEntries: [] } : backup.data
  if (Object.keys(data).length !== tableNames.length) throw new Error('As tabelas do backup são incompatíveis.')
  const indexes = {}
  for (const name of tableNames) {
    if (!Array.isArray(data[name]) || !data[name].every((row) => object(row) && nonempty(row.id) && validate[name](row))) {
      throw new Error(`O backup contém registros inválidos em ${name}.`)
    }
    indexes[name] = indexBy(data[name], (row) => row.id, name)
  }
  indexBy(data.weightEntries, (row) => row.date, 'datas de peso')
  indexBy(data.workoutSets, (row) => JSON.stringify([row.sessionId, row.sessionExerciseId, row.setNumber]), 'séries')
  const knownExercise = (id) => indexes.exercises.has(id) || getCatalogExercise(id) !== undefined

  for (const routine of data.routines) {
    if (!routine.exercises.every((item) => checkTargets(item) && nonempty(item.id) && knownExercise(item.exerciseId))) {
      throw new Error('Uma ficha contém exercícios inválidos.')
    }
    indexBy(routine.exercises, (item) => item.id, 'exercícios da ficha')
  }

  const snapshots = new Map()
  for (const session of data.workoutSessions) {
    if (!indexes.routines.has(session.routineId) || !session.exercises.every((item) => checkTargets(item)
      && nonempty(item.sessionExerciseId) && nonempty(item.name) && knownExercise(item.exerciseId))) {
      throw new Error('Uma sessão contém referências inválidas.')
    }
    snapshots.set(session.id, indexBy(session.exercises, (item) => item.sessionExerciseId, 'exercícios da sessão'))
  }
  if (data.workoutSessions.filter((session) => session.status === 'active').length > 1) {
    throw new Error('O backup contém mais de uma sessão ativa.')
  }
  for (const set of data.workoutSets) {
    const exercise = snapshots.get(set.sessionId)?.get(set.sessionExerciseId)
    if (exercise?.exerciseId !== set.exerciseId) throw new Error('Uma série não pertence ao exercício indicado na sessão.')
    const fields = trackingFields(exercise.trackingMode)
    const valid = (value, check, required) => required && set.completed ? check(value) : optional(check)(value)
    if (!valid(set.reps, positiveInt, fields.reps) || !valid(set.durationSeconds, positiveInt, fields.duration)
      || !valid(set.distanceMeters, positive, fields.distance)) throw new Error('Uma série contém valores inválidos.')
  }
  return { ...backup, schemaVersion, data }
}

export function parseBackup(text) {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_SIZE) throw new Error('O backup ultrapassa 10 MB.')
  let backup
  try {
    backup = JSON.parse(text)
  } catch {
    throw new Error('O arquivo não contém JSON válido.')
  }
  return validateBackup(backup)
}

export function buildBackup(database = db) {
  const tables = tableNames.map((name) => database.table(name))
  return database.transaction('r', tables, async () => {
    const entries = await Promise.all(tables.map(async (table) => [table.name, await table.toArray()]))
    return { format, schemaVersion, appVersion, exportedAt: new Date().toISOString(), data: Object.fromEntries(entries) }
  })
}

export async function restoreBackup(backup, database = db) {
  const { data } = validateBackup(backup)
  const tables = tableNames.map((name) => database.table(name))
  await database.transaction('rw', tables, async () => {
    for (const table of tables) {
      await table.clear()
      await table.bulkAdd(data[table.name])
    }
    await initializeSettings(database)
  })
}
