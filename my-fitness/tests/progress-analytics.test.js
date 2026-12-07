import { describe, expect, it } from 'vitest'
import { computeProgressAnalytics, cutoffDateForPeriod, estimateOneRepMax } from '../src/features/progress/progressAnalytics.js'

describe('progresso e analytics v1.1.0', () => {
  it('calcula datas de corte corretamente para dia, semana, mês e ano', () => {
    expect(cutoffDateForPeriod('day', '2026-12-06')).toBe('2026-12-06')
    expect(cutoffDateForPeriod('week', '2026-12-06')).toBe('2026-11-30')
    expect(cutoffDateForPeriod('month', '2026-12-06')).toBe('2026-11-07')
    expect(cutoffDateForPeriod('year', '2026-12-06')).toBe('2025-12-07')
  })

  it('estima 1RM pela fórmula de Epley', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100)
    expect(estimateOneRepMax(100, 10)).toBe(133.3)
    expect(estimateOneRepMax(0, 10)).toBeNull()
  })

  it('consolida sessões, recorde pessoal de carga, variação de peso e séries de Peso/Carga/Força', () => {
    const weights = [
      { id: 'w1', date: '2026-11-10', weightKg: 78.0 },
      { id: 'w2', date: '2026-12-01', weightKg: 79.2 },
      { id: 'w3', date: '2026-12-06', weightKg: 79.5 },
    ]
    const sessions = [
      {
        id: 's1',
        date: '2026-12-01',
        status: 'completed',
        exercises: [{ sessionExerciseId: 'e1', name: 'Supino reto' }],
      },
      {
        id: 's2',
        date: '2026-12-05',
        status: 'completed',
        exercises: [{ sessionExerciseId: 'e2', name: 'Agachamento livre' }],
      },
      {
        id: 's3',
        date: '2026-12-06',
        status: 'cancelled',
        exercises: [{ sessionExerciseId: 'e3', name: 'Leg press' }],
      },
    ]
    const sets = [
      { id: 'set1', sessionId: 's1', sessionExerciseId: 'e1', weightKg: 80, reps: 8, completed: true },
      { id: 'set2', sessionId: 's2', sessionExerciseId: 'e2', weightKg: 120, reps: 6, completed: true },
      { id: 'set3', sessionId: 's3', sessionExerciseId: 'e3', weightKg: 250, reps: 10, completed: true },
    ]

    const monthStats = computeProgressAnalytics({
      weights,
      sessions,
      sets,
      period: 'month',
      referenceDate: '2026-12-06',
    })

    expect(monthStats.sessionCount).toBe(2)
    expect(monthStats.prLoadKg).toBe(120)
    expect(monthStats.prExerciseName).toBe('Agachamento livre')
    expect(monthStats.weightDeltaKg).toBe(1.5)
    expect(monthStats.peakStrengthKg).toBe(144)
    expect(monthStats.weightSeries).toHaveLength(3)
    expect(monthStats.loadSeries).toEqual([
      { date: '2026-12-01', value: 80 },
      { date: '2026-12-05', value: 120 },
    ])
    expect(monthStats.strengthSeries).toEqual([
      { date: '2026-12-01', value: 101.3 },
      { date: '2026-12-05', value: 144 },
    ])
  })
})
