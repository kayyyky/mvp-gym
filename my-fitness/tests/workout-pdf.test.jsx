import 'fake-indexeddb/auto'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createDatabase } from '../src/db/database.js'
import { saveCardio } from '../src/features/workouts/cardioService.js'
import {
  buildWorkoutPdfData,
  buildWorkoutPdfFilename,
  exportWorkoutSessionPdf,
  generateWorkoutPdfBytes,
} from '../src/features/workouts/workoutPdf.js'
import WorkoutSummaryCard from '../src/features/workouts/WorkoutSummaryCard.jsx'

function decodePdfLatin1(bytes) {
  return Buffer.from(bytes).toString('latin1')
}

const sampleSession = {
  id: 'sess-1',
  date: '2026-12-05',
  routineName: 'Treino A — Peito, Core e Condicionamento',
  status: 'completed',
  startedAt: '2026-12-05T10:00:00.000Z',
  endedAt: '2026-12-05T10:48:00.000Z',
  exercises: [
    {
      sessionExerciseId: 'se-1',
      exerciseId: 'supino-reto-com-barra',
      name: 'Supino reto com barra',
      muscleGroup: 'Peito',
      trackingMode: 'reps-load',
      targetSets: 3,
      targetReps: '8-12',
      referenceWeightKg: 60,
      primaryMuscles: ['Peitoral maior'],
      secondaryMuscles: ['Tríceps braquial'],
    },
    {
      sessionExerciseId: 'se-2',
      exerciseId: 'prancha-abdominal',
      name: 'Prancha abdominal',
      muscleGroup: 'Abdômen',
      trackingMode: 'duration',
      targetSets: 2,
      targetDurationSeconds: 60,
      referenceWeightKg: 0,
      primaryMuscles: ['Reto abdominal'],
      secondaryMuscles: [],
    },
    {
      sessionExerciseId: 'se-3',
      exerciseId: 'caminhada-fazendeiro',
      name: 'Caminhada do fazendeiro',
      muscleGroup: 'Corpo todo',
      trackingMode: 'duration-distance',
      targetSets: 2,
      targetDurationSeconds: 45,
      targetDistanceMeters: 50,
      referenceWeightKg: 24,
      primaryMuscles: ['Antebraços'],
      secondaryMuscles: ['Trapézio'],
    },
  ],
}

const sampleSets = [
  { id: 'set-1', sessionId: 'sess-1', sessionExerciseId: 'se-1', setNumber: 1, weightKg: 60, reps: 10, completed: true },
  { id: 'set-2', sessionId: 'sess-1', sessionExerciseId: 'se-1', setNumber: 2, weightKg: 62.5, reps: 8, completed: true },
  { id: 'set-3', sessionId: 'sess-1', sessionExerciseId: 'se-2', setNumber: 1, weightKg: 0, durationSeconds: 60, completed: true },
  { id: 'set-4', sessionId: 'sess-1', sessionExerciseId: 'se-3', setNumber: 1, weightKg: 24, durationSeconds: 45, distanceMeters: 50, completed: true },
]

const sampleCardios = [
  { id: 'c-1', date: '2026-12-05', kind: 'walk', minutes: 30, speedKmh: 5.5, distanceKm: 2.75, activeCalories: 132 },
  { id: 'c-2', date: '2026-12-05', kind: 'run', minutes: 15, speedKmh: 10, distanceKm: 2.5, activeCalories: null },
  { id: 'c-other', date: '2026-12-04', kind: 'run', minutes: 20, speedKmh: 9, distanceKm: 3, activeCalories: 210 },
]

describe('Exportação em PDF da sessão concluída', () => {
  it('renderiza o botão Exportar PDF no WorkoutSummaryCard apenas quando habilitado', () => {
    const summary = {
      exerciseCount: 3,
      sets: 4,
      reps: 18,
      averageLoadKg: 36.63,
      volumeKg: 1100,
      minutes: 48,
      primary: ['Peitoral maior'],
      secondary: ['Tríceps braquial'],
    }

    const withoutAction = renderToStaticMarkup(<WorkoutSummaryCard title="Resumo do dia" summary={summary} />)
    expect(withoutAction).not.toContain('Exportar PDF')

    const withAction = renderToStaticMarkup(
      <WorkoutSummaryCard title="Resumo do treino" summary={summary} onExportPdf={() => {}} />,
    )
    expect(withAction).toContain('Exportar PDF')

    const busyHtml = renderToStaticMarkup(
      <WorkoutSummaryCard title="Resumo do treino" summary={summary} onExportPdf={() => {}} exportingPdf />,
    )
    expect(busyHtml).toContain('Gerando PDF...')
    expect(busyHtml).toContain('aria-busy="true"')
  })

  it('gera nome de arquivo seguro e monta dados em português com séries e cardios do mesmo dia', () => {
    expect(buildWorkoutPdfFilename(sampleSession)).toBe('mvp-treino-2026-12-05-treino-a-peito-core-e-condicionamento.pdf')

    const data = buildWorkoutPdfData({
      session: sampleSession,
      sets: sampleSets,
      cardioEntries: sampleCardios,
    })

    expect(data.dateLabel).toBe('05/12/2026')
    expect(data.title).toContain('Treino A')
    expect(data.exercises).toHaveLength(3)
    expect(data.exercises[0].sets[1].details).toContain('Carga: 62,5 kg')
    expect(data.exercises[0].sets[1].details).toContain('Reps: 8')
    expect(data.exercises[1].sets[0].details).toContain('Peso corporal (0 kg)')
    expect(data.exercises[1].sets[0].details).toContain('Duração: 60 s')
    expect(data.exercises[2].sets[0].details).toContain('Distância: 50 m')

    expect(data.cardios).toHaveLength(2)
    expect(data.cardios[0].typeLabel).toBe('Caminhada')
    expect(data.cardios[0].details).toContain('30 min')
    expect(data.cardios[0].details).toContain('5,5 km/h')
    expect(data.cardios[0].details).toContain('2,75 km')
    expect(data.cardios[0].details).toContain('~132 kcal estimadas')
    expect(data.cardios[1].typeLabel).toBe('Corrida')
    expect(data.cardios[1].details).toContain('kcal estimadas indisponíveis')
  })

  it('gera um PDF real válido com conteúdo em português e paginação automática para sessões longas', async () => {
    const single = await generateWorkoutPdfBytes({
      session: sampleSession,
      sets: sampleSets,
      cardioEntries: sampleCardios,
    })

    const raw = decodePdfLatin1(single.bytes)
    expect(raw.startsWith('%PDF-1.')).toBe(true)
    expect(raw.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(single.pageCount).toBe(1)
    expect(raw).toContain('05/12/2026')
    expect(raw).toContain('Supino reto com barra')
    expect(raw).toContain('Prancha abdominal')
    expect(raw).toContain('Caminhada do fazendeiro')
    expect(raw).toContain('Cardios do dia')
    expect(raw).toContain('Caminhada')
    expect(raw).toContain('132 kcal estimadas')
    expect(raw).toContain('Dados privados gerados localmente no dispositivo')

    const manyExercises = Array.from({ length: 22 }, (_, i) => ({
      sessionExerciseId: `ex-${i + 1}`,
      name: `Exercício completo número ${i + 1}`,
      muscleGroup: 'Full body',
      targetSets: 4,
      targetReps: '10',
    }))
    const manySets = manyExercises.flatMap((ex) =>
      [1, 2, 3, 4].map((setNumber) => ({
        id: `${ex.sessionExerciseId}-${setNumber}`,
        sessionId: 'sess-long',
        sessionExerciseId: ex.sessionExerciseId,
        setNumber,
        weightKg: 20 + setNumber * 2.5,
        reps: 10,
        completed: true,
      })),
    )

    const multi = await generateWorkoutPdfBytes({
      session: { ...sampleSession, id: 'sess-long', exercises: manyExercises },
      sets: manySets,
      cardioEntries: sampleCardios,
    })

    const multiRaw = decodePdfLatin1(multi.bytes)
    expect(multi.pageCount).toBeGreaterThan(1)
    expect(multiRaw).toContain(`de ${multi.pageCount}`)
  })

  it('lê cardios do mesmo dia no IndexedDB local e dispara download real sem usar window.print', async () => {
    const database = createDatabase(`pdf-export-${crypto.randomUUID()}`)
    const click = vi.fn()
    const remove = vi.fn()
    const anchor = { href: '', download: '', click, remove }
    const append = vi.fn()
    const createObjectURL = vi.fn(() => 'blob:local-pdf')
    const revokeObjectURL = vi.fn()

    const originalDocument = globalThis.document
    const originalCreateObjectURL = URL.createObjectURL
    const originalRevokeObjectURL = URL.revokeObjectURL

    globalThis.document = {
      createElement: vi.fn(() => anchor),
      body: { append },
    }
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL

    try {
      await saveCardio({ date: '2026-12-05', kind: 'walk', minutes: 25, speedKmh: 5, weightKg: 80 }, database)
      await saveCardio({ date: '2026-12-04', kind: 'run', minutes: 20, speedKmh: 9, weightKg: 80 }, database)

      const result = await exportWorkoutSessionPdf({
        session: sampleSession,
        sets: sampleSets,
        database,
      })

      expect(result.filename).toBe('mvp-treino-2026-12-05-treino-a-peito-core-e-condicionamento.pdf')
      expect(result.size).toBeGreaterThan(1000)
      expect(createObjectURL).toHaveBeenCalledTimes(1)
      expect(anchor.download).toBe(result.filename)
      expect(append).toHaveBeenCalledWith(anchor)
      expect(click).toHaveBeenCalledTimes(1)
      expect(remove).toHaveBeenCalledTimes(1)
    } finally {
      globalThis.document = originalDocument
      URL.createObjectURL = originalCreateObjectURL
      URL.revokeObjectURL = originalRevokeObjectURL
      await database.delete()
    }
  })
})
