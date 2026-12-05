import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { createDatabase } from '../src/db/database.js'
import { saveSettings } from '../src/features/settings/settingsService.js'
import { calculateNutritionTargets, calculateTmb } from '../src/utils/tmb.js'

const createdDbs = []

afterEach(async () => {
  while (createdDbs.length > 0) {
    const { name, instance } = createdDbs.pop()
    instance.close()
    await Dexie.delete(name)
  }
})

describe('cálculo de TMB e metas automáticas', () => {
  it('calcula TMB pela fórmula de Mifflin-St Jeor para masculino e feminino', () => {
    // 10*75 + 6.25*175 - 5*25 + 5 = 750 + 1093.75 - 125 + 5 = 1723.75 -> 1724
    expect(calculateTmb({ sex: 'male', weightKg: 75, heightCm: 175, ageYears: 25 })).toBe(1724)
    // 10*60 + 6.25*165 - 5*28 - 161 = 600 + 1031.25 - 140 - 161 = 1330.25 -> 1330
    expect(calculateTmb({ sex: 'female', weightKg: 60, heightCm: 165, ageYears: 28 })).toBe(1330)
  })

  it('retorna null quando faltam dados ou valores são inválidos', () => {
    expect(calculateTmb({ sex: '', weightKg: 75, heightCm: 175, ageYears: 25 })).toBeNull()
    expect(calculateTmb({ sex: 'male', weightKg: 0, heightCm: 175, ageYears: 25 })).toBeNull()
    expect(calculateNutritionTargets({ sex: 'male', weightKg: 75, heightCm: null, ageYears: 25 })).toBeNull()
  })

  it('calcula metas coerentes de hipertrofia, déficit calórico e água', () => {
    const hypertrophy = calculateNutritionTargets({
      sex: 'male',
      weightKg: 75,
      heightCm: 175,
      ageYears: 25,
      activityLevel: 'moderate',
      goalType: 'hypertrophy',
    })
    const deficit = calculateNutritionTargets({
      sex: 'male',
      weightKg: 75,
      heightCm: 175,
      ageYears: 25,
      activityLevel: 'moderate',
      goalType: 'deficit',
    })

    expect(hypertrophy.tmb).toBe(1724)
    expect(hypertrophy.tdee).toBe(2672)
    expect(hypertrophy.calorieGoal).toBeGreaterThan(hypertrophy.tdee)
    expect(deficit.calorieGoal).toBeLessThan(deficit.tdee)
    expect(deficit.proteinGoal).toBeGreaterThan(hypertrophy.proteinGoal)
    expect(hypertrophy.carbsGoal).toBeGreaterThan(deficit.carbsGoal)
    expect(hypertrophy.waterGoalMl).toBe(3000)
  })

  it('persiste perfil de TMB, objetivo e meta de água via saveSettings', async () => {
    const name = `myFitness-tmb-${crypto.randomUUID()}`
    const database = createDatabase(name)
    createdDbs.push({ name, instance: database })

    const saved = await saveSettings({
      sex: 'male',
      currentWeightKg: '80',
      heightCm: '180',
      ageYears: '26',
      activityLevel: 'moderate',
      goalType: 'recomp',
      calorieGoal: '2640',
      proteinGoal: '176',
      carbsGoal: '330',
      fatGoal: '68',
      waterGoalMl: '3200',
      weightGoal: '78',
    }, database)

    expect(saved.goalType).toBe('recomp')
    expect(saved.waterGoalMl).toBe(3200)
    expect(saved.tmbKcal).toBe(1800)
    expect(saved.tdeeKcal).toBe(2790)

    const persisted = await database.settings.get('default')
    expect(persisted).toEqual(saved)
  })
})
