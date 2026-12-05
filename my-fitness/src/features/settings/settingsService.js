import { db } from '../../db/database.js'
import { SETTINGS_ID } from '../../db/seed.js'
import { ACTIVITY_LEVELS, calculateNutritionTargets, GOAL_OBJECTIVES, SEX_OPTIONS } from '../../utils/tmb.js'
import { numberInput } from '../../utils/validation.js'

export const goalLabels = {
  calorieGoal: 'Calorias (kcal)',
  proteinGoal: 'Proteínas (g)',
  carbsGoal: 'Carboidratos (g)',
  fatGoal: 'Gorduras (g)',
  waterGoalMl: 'Água (ml)',
  weightGoal: 'Peso alvo (kg)',
}

function optionalOption(value, allowed, label) {
  if (value === undefined || value === null || String(value).trim() === '') return null
  if (!Object.hasOwn(allowed, value)) throw new Error(`${label} inválido.`)
  return value
}

export async function saveSettings(input, database = db) {
  const goals = Object.fromEntries(Object.entries(goalLabels).map(([key, label]) => {
    const goal = numberInput(input[key], label, { optional: true })
    if (goal === 0) throw new Error(`A meta de ${label.toLowerCase()} deve ser maior que zero.`)
    return [key, goal]
  }))

  const sex = optionalOption(input.sex, SEX_OPTIONS, 'Sexo biológico')
  const activityLevel = optionalOption(input.activityLevel, ACTIVITY_LEVELS, 'Nível de atividade')
  const goalType = optionalOption(input.goalType, GOAL_OBJECTIVES, 'Objetivo')

  const currentWeightKg = numberInput(input.currentWeightKg, 'Peso atual (kg)', { optional: true })
  if (currentWeightKg === 0) throw new Error('O peso atual deve ser maior que zero.')

  const heightCm = numberInput(input.heightCm, 'Altura (cm)', { optional: true })
  if (heightCm === 0) throw new Error('A altura deve ser maior que zero.')

  const ageYears = numberInput(input.ageYears, 'Idade (anos)', { optional: true, integer: true })
  if (ageYears === 0) throw new Error('A idade deve ser maior que zero.')

  const calculated = sex && currentWeightKg && heightCm && ageYears
    ? calculateNutritionTargets({
      sex,
      weightKg: currentWeightKg,
      heightCm,
      ageYears,
      activityLevel: activityLevel ?? 'moderate',
      goalType: goalType ?? 'hypertrophy',
    })
    : null

  const value = {
    id: SETTINGS_ID,
    ...goals,
    sex,
    ageYears,
    heightCm,
    currentWeightKg,
    activityLevel,
    goalType,
    tmbKcal: calculated?.tmb ?? null,
    tdeeKcal: calculated?.tdee ?? null,
    updatedAt: new Date().toISOString(),
  }

  await database.settings.put(value)
  return value
}
