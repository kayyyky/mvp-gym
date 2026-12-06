import { db } from '../../db/database.js'
import { isLocalDate } from '../../utils/date.js'
import { numberInput } from '../../utils/validation.js'
import { CARDIO_TYPES } from './tracking.js'

// Representative speeds (km/h) and METs from the 2024 Adult Compendium.
// https://pacompendium.com/walking/ and https://pacompendium.com/running/
const metBySpeed = {
  walk: [[1.6, 2.3], [2.5, 2.8], [3.5, 3], [4.3, 3.5], [5.1, 3.8], [5.9, 4.8], [6.7, 5.8], [7.6, 6.8], [8.4, 8.3]],
  run: [[5, 3.3], [6.6, 6.5], [7.3, 7.8], [8.2, 8.5], [9.1, 9], [9.9, 9.3], [10.8, 10.5], [11.3, 11], [12.1, 11.8], [12.9, 12], [14.5, 13], [16.1, 14.8], [17.7, 16.8], [19.3, 18.5], [20.9, 19.8], [22.5, 23]],
}

// MET médio de referência (Compendium of Physical Activities) para atividades sem tabela por velocidade
const fixedMetByKind = {
  'bicicleta-ergometrica': 6.8,
  'bicicleta-reclinada': 5.5,
  'eliptico-com-bracos-moveis': 5.0,
  'simulador-de-escada': 8.8,
  'remo-ergometrico': 7.0,
  'pular-corda': 11.8,
  'air-bike': 8.5,
  skierg: 7.5,
  polichinelo: 8.0,
}

const SPEED_REQUIRED_KINDS = new Set(['walk', 'run', 'caminhada-na-esteira', 'caminhada-inclinada', 'corrida-na-esteira'])

export function cardioRequiresSpeed(kind) {
  return SPEED_REQUIRED_KINDS.has(kind)
}

export function calculateCardio({ kind, minutes, speedKmh, weightKg }) {
  if (!Object.hasOwn(CARDIO_TYPES, kind)) throw new Error('Escolha uma atividade de cardio válida.')
  const duration = numberInput(minutes, 'Tempo', { min: 0.01 })
  const requiresSpeed = cardioRequiresSpeed(kind)
  const speed = numberInput(speedKmh, 'Velocidade', { optional: !requiresSpeed, min: 0.01 })
  const weight = numberInput(weightKg, 'Peso corporal', { optional: true, min: 0.01 })
  const hours = duration / 60
  const distanceKm = speed !== null ? speed * hours : 0

  let activeCalories = null
  if (weight !== null) {
    if (Object.hasOwn(fixedMetByKind, kind)) {
      activeCalories = Math.round((fixedMetByKind[kind] - 1) * weight * hours)
    } else if (speed !== null) {
      const curveKey = kind === 'run' || kind === 'corrida-na-esteira' ? 'run' : 'walk'
      const supportedSpeed = curveKey === 'walk' ? speed >= 1 && speed <= 8.9 : speed >= 4.2 && speed <= 22.6
      if (supportedSpeed) {
        const nearest = metBySpeed[curveKey].reduce((best, row) => Math.abs(row[0] - speed) < Math.abs(best[0] - speed) ? row : best)
        const inclineFactor = kind === 'caminhada-inclinada' ? 1.25 : 1
        activeCalories = Math.round((nearest[1] * inclineFactor - 1) * weight * hours)
      }
    }
  }

  return {
    minutes: duration,
    speedKmh: speed,
    weightKg: weight,
    distanceKm,
    activeCalories,
  }
}

export function listCardio(date, database = db) {
  return database.cardioEntries.where('date').equals(date).reverse().sortBy('createdAt')
}

export function latestCardioWeight(date, database = db) {
  return database.weightEntries.where('date').belowOrEqual(date).last()
}

export async function saveCardio(input, database = db) {
  if (!isLocalDate(input.date)) throw new Error('Informe uma data válida.')
  return database.transaction('rw', database.cardioEntries, database.weightEntries, async () => {
    const existing = input.id ? await database.cardioEntries.get(input.id) : null
    if (input.id && !existing) throw new Error('Registro de cardio não encontrado.')
    const weightKg = input.weightKg === '' || input.weightKg == null
      ? (await latestCardioWeight(input.date, database))?.weightKg
      : input.weightKg
    const record = {
      ...calculateCardio({ ...input, weightKg }),
      id: existing?.id ?? crypto.randomUUID(), date: input.date, kind: input.kind,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }
    await database.cardioEntries.put(record)
    return record
  })
}

export function deleteCardio(id, database = db) { return database.cardioEntries.delete(id) }
