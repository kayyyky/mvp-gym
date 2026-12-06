import { db } from '../../db/database.js'
import { SETTINGS_ID } from '../../db/seed.js'
import { weekday } from '../../utils/date.js'
import { sumNutrition } from '../../utils/nutrition.js'

export function readDashboard(date, database = db) {
  const { foodEntries, routines, workoutSessions, weightEntries, settings, cardioEntries } = database
  return database.transaction('r', [foodEntries, routines, workoutSessions, weightEntries, settings, cardioEntries], async () => {
    const [foods, templates, sessions, active, weight, goals, cardio] = await Promise.all([
      foodEntries.where('date').equals(date).toArray(),
      routines.orderBy('name').toArray(),
      workoutSessions.where('date').equals(date).sortBy('startedAt'),
      workoutSessions.where('status').equals('active').first(),
      weightEntries.orderBy('date').last(),
      settings.get(SETTINGS_ID),
      cardioEntries.where('date').equals(date).toArray(),
    ])
    return {
      totals: sumNutrition(foods),
      planned: templates.filter((routine) => !routine.archived && routine.weekdays.includes(weekday(date))),
      completed: sessions.filter((session) => session.status === 'completed').reverse(),
      active,
      weight,
      goals,
      cardio: cardio.reduce((total, entry) => ({
        count: total.count + 1,
        minutes: total.minutes + entry.minutes,
        distanceKm: total.distanceKm + entry.distanceKm,
        calories: total.calories + (entry.activeCalories ?? 0),
        estimatedCount: total.estimatedCount + Number(entry.activeCalories != null),
      }), { count: 0, minutes: 0, distanceKm: 0, calories: 0, estimatedCount: 0 }),
    }
  })
}
