export const SEX_OPTIONS = {
  male: { label: 'Masculino', offset: 5 },
  female: { label: 'Feminino', offset: -161 },
}

export const ACTIVITY_LEVELS = {
  sedentary: { label: 'Sedentário (sem treino)', factor: 1.2 },
  light: { label: 'Treino leve (1–2x/sem)', factor: 1.375 },
  moderate: { label: 'Musculação regular (3–5x/sem)', factor: 1.55 },
  intense: { label: 'Treino intenso (6–7x/sem)', factor: 1.725 },
  athlete: { label: 'Atleta / 2 treinos por dia', factor: 1.9 },
}

export const GOAL_OBJECTIVES = {
  hypertrophy: {
    label: 'Hipertrofia',
    description: 'Superávit controlado (+300 kcal) com alta proteína e carboidrato para ganho de massa muscular.',
    calorieDelta: 300,
    proteinPerKg: 2.0,
    fatPerKg: 0.9,
    waterMlPerKg: 40,
  },
  deficit: {
    label: 'Déficit calórico',
    description: 'Redução calórica (-450 kcal) com proteína elevada para perder gordura preservando massa magra.',
    calorieDelta: -450,
    proteinPerKg: 2.2,
    fatPerKg: 0.8,
    waterMlPerKg: 40,
  },
  recomp: {
    label: 'Recomposição corporal',
    description: 'Déficit leve (-150 kcal) e proteína alta para reduzir gordura enquanto ganha força e massa.',
    calorieDelta: -150,
    proteinPerKg: 2.2,
    fatPerKg: 0.85,
    waterMlPerKg: 40,
  },
  maintenance: {
    label: 'Manutenção',
    description: 'Calorias equilibradas ao gasto diário para manter peso, saúde e rendimento na academia.',
    calorieDelta: 0,
    proteinPerKg: 1.8,
    fatPerKg: 0.9,
    waterMlPerKg: 35,
  },
  performance: {
    label: 'Performance e força',
    description: 'Energia extra (+150 kcal) com maior oferta de carboidratos e hidratação para treinos intensos.',
    calorieDelta: 150,
    proteinPerKg: 1.8,
    fatPerKg: 0.85,
    waterMlPerKg: 45,
  },
}

const MIN_CALORIES = 1200

/**
 * Calcula a Taxa Metabólica Basal (TMB) pela equação de Mifflin-St Jeor.
 */
export function calculateTmb({ sex, weightKg, heightCm, ageYears }) {
  if (!Object.hasOwn(SEX_OPTIONS, sex)) return null
  if (![weightKg, heightCm, ageYears].every((value) => Number.isFinite(value) && value > 0)) {
    return null
  }
  const raw = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + SEX_OPTIONS[sex].offset
  return Math.max(800, Math.round(raw))
}

/**
 * Calcula TMB, GET (gasto diário total) e metas automáticas de kcal, macros e água.
 */
export function calculateNutritionTargets({
  sex,
  weightKg,
  heightCm,
  ageYears,
  activityLevel = 'moderate',
  goalType = 'hypertrophy',
}) {
  const tmb = calculateTmb({ sex, weightKg, heightCm, ageYears })
  if (tmb == null) return null
  if (!Object.hasOwn(ACTIVITY_LEVELS, activityLevel) || !Object.hasOwn(GOAL_OBJECTIVES, goalType)) {
    return null
  }

  const activity = ACTIVITY_LEVELS[activityLevel]
  const objective = GOAL_OBJECTIVES[goalType]
  const tdee = Math.round(tmb * activity.factor)

  let calorieGoal = Math.round((tdee + objective.calorieDelta) / 10) * 10
  calorieGoal = Math.max(MIN_CALORIES, calorieGoal)

  const proteinGoal = Math.round(weightKg * objective.proteinPerKg)
  const fatGoal = Math.round(weightKg * objective.fatPerKg)

  const remainingCalories = calorieGoal - proteinGoal * 4 - fatGoal * 9
  const carbsGoal = Math.max(50, Math.round(remainingCalories / 4))

  // Ajusta o total calórico caso o piso mínimo de carboidratos eleve a soma dos macros
  const macroCalories = proteinGoal * 4 + fatGoal * 9 + carbsGoal * 4
  if (macroCalories > calorieGoal) {
    calorieGoal = Math.round(macroCalories / 10) * 10
  }

  // Arredonda água para múltiplos de 50 ml (mínimo 1500 ml)
  const waterGoalMl = Math.max(1500, Math.round((weightKg * objective.waterMlPerKg) / 50) * 50)

  return {
    tmb,
    tdee,
    calorieGoal,
    proteinGoal,
    carbsGoal,
    fatGoal,
    waterGoalMl,
    goalType,
    activityLevel,
  }
}
