import { db } from '../../db/database.js'
import { formatNumber } from '../../utils/validation.js'
import { listCardio } from './cardioService.js'
import { CARDIO_TYPES, summarizeSet } from './tracking.js'
import { formatLocalDatePtBr, formatTimePtBr } from './workoutService.js'
import { summarizeWorkout } from './workoutSummary.js'

const PAGE_MARGIN = 15
const FOOTER_HEIGHT = 12
const LINE_HEIGHT = 5.2

function sanitizePdfText(value) {
  return String(value ?? '')
    .replaceAll('≈', '~')
    .replaceAll('\u00A0', ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, '')
    .trim()
}

function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

export function buildWorkoutPdfFilename(session) {
  const datePart = session?.date && /^\d{4}-\d{2}-\d{2}$/.test(session.date) ? session.date : 'sessao'
  const namePart = slugify(session?.routineName || 'treino') || 'treino'
  return `mvp-treino-${datePart}-${namePart}.pdf`
}

export function formatPdfSetDetails(set) {
  const parts = []
  if (set.weightKg === 0) {
    parts.push('Carga: Peso corporal (0 kg)')
  } else if (Number.isFinite(set.weightKg) && set.weightKg > 0) {
    parts.push(`Carga: ${formatNumber(set.weightKg)} kg`)
  }
  if (set.reps != null) {
    parts.push(`Reps: ${formatNumber(set.reps)}`)
  }
  if (set.durationSeconds != null) {
    parts.push(`Duração: ${formatNumber(set.durationSeconds)} s`)
  }
  if (set.distanceMeters != null) {
    parts.push(`Distância: ${formatNumber(set.distanceMeters)} m`)
  }
  return parts.length > 0 ? parts.join(' · ') : 'Sem medidas'
}

export function formatPdfCardioDetails(entry) {
  const typeLabel = CARDIO_TYPES[entry.kind] ?? entry.kind ?? 'Cardio'
  const parts = [
    `${formatNumber(entry.minutes)} min`,
    `${formatNumber(entry.speedKmh)} km/h`,
    `${formatNumber(entry.distanceKm)} km`,
  ]
  if (entry.activeCalories != null) {
    parts.push(`~${formatNumber(entry.activeCalories)} kcal estimadas`)
  } else {
    parts.push('kcal estimadas indisponíveis')
  }
  return {
    typeLabel,
    details: parts.join(' · '),
  }
}

export function buildWorkoutPdfData({ session, sets = [], cardioEntries = [] }) {
  if (!session) throw new Error('Sessão de treino não encontrada para exportação.')

  const summary = summarizeWorkout([session], sets)
  const startedLabel = session.startedAt ? formatTimePtBr(session.startedAt) : null
  const endedLabel = session.endedAt ? formatTimePtBr(session.endedAt) : null
  const timeRange = startedLabel && endedLabel && startedLabel !== '--:--' && endedLabel !== '--:--'
    ? `${startedLabel} às ${endedLabel}`
    : null

  const exercises = (session.exercises ?? []).map((exercise, index) => {
    const recordedSets = sets
      .filter((set) => set.sessionExerciseId === exercise.sessionExerciseId && set.completed !== false)
      .sort((a, b) => a.setNumber - b.setNumber)
      .map((set) => ({
        setNumber: set.setNumber,
        details: formatPdfSetDetails(set),
      }))

    const targetSummary = summarizeSet({
      reps: exercise.targetReps,
      durationSeconds: exercise.targetDurationSeconds,
      distanceMeters: exercise.targetDistanceMeters,
      weightKg: exercise.referenceWeightKg,
    })

    return {
      index: index + 1,
      name: exercise.name || `Exercício ${index + 1}`,
      muscleGroup: exercise.muscleGroup || '',
      targetLabel: exercise.targetSets ? `Meta: ${exercise.targetSets} séries · ${targetSummary}` : '',
      sets: recordedSets,
    }
  })

  const sameDayCardios = cardioEntries
    .filter((entry) => !session.date || !entry.date || entry.date === session.date)
    .map((entry) => ({
      id: entry.id,
      ...formatPdfCardioDetails(entry),
    }))

  return {
    title: session.routineName?.trim() || 'Treino concluído',
    dateLabel: formatLocalDatePtBr(session.date),
    timeRange,
    summary,
    exercises,
    cardios: sameDayCardios,
  }
}

export async function generateWorkoutPdfBytes({ session, sets = [], cardioEntries = [] }) {
  const data = buildWorkoutPdfData({ session, sets, cardioEntries })
  const filename = buildWorkoutPdfFilename(session)
  const { jsPDF } = await import('jspdf')

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const contentWidth = pageWidth - PAGE_MARGIN * 2
  const maxY = pageHeight - PAGE_MARGIN - FOOTER_HEIGHT

  let cursorY = PAGE_MARGIN

  function ensureSpace(requiredHeight) {
    if (cursorY + requiredHeight > maxY) {
      doc.addPage()
      cursorY = PAGE_MARGIN
    }
  }

  function writeWrapped(text, { x = PAGE_MARGIN, width = contentWidth, fontSize = 10, fontStyle = 'normal', color = [30, 30, 38], lineGap = LINE_HEIGHT } = {}) {
    doc.setFont('helvetica', fontStyle)
    doc.setFontSize(fontSize)
    doc.setTextColor(...color)
    const lines = doc.splitTextToSize(sanitizePdfText(text), width)
    for (const line of lines) {
      ensureSpace(lineGap)
      doc.text(line, x, cursorY)
      cursorY += lineGap
    }
  }

  function drawSectionHeading(title) {
    ensureSpace(14)
    cursorY += 2
    doc.setDrawColor(210, 195, 160)
    doc.setLineWidth(0.35)
    doc.line(PAGE_MARGIN, cursorY, pageWidth - PAGE_MARGIN, cursorY)
    cursorY += 5.5
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(36, 20, 62)
    doc.text(sanitizePdfText(title), PAGE_MARGIN, cursorY)
    cursorY += 6
  }

  // Cabeçalho do documento
  doc.setFillColor(24, 15, 42)
  doc.roundedRect(PAGE_MARGIN, cursorY, contentWidth, 24, 3, 3, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(231, 199, 125)
  doc.text(sanitizePdfText('MVP · RESUMO DA SESSÃO CONCLUÍDA'), PAGE_MARGIN + 5, cursorY + 7)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(255, 255, 255)
  const titleLines = doc.splitTextToSize(sanitizePdfText(data.title), contentWidth - 10)
  doc.text(titleLines[0] || 'Treino concluído', PAGE_MARGIN + 5, cursorY + 14.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(220, 215, 232)
  const subtitle = data.timeRange
    ? `Data: ${data.dateLabel} · Horário: ${data.timeRange}`
    : `Data: ${data.dateLabel}`
  doc.text(sanitizePdfText(subtitle), PAGE_MARGIN + 5, cursorY + 20.5)

  cursorY += 30

  // Resumo geral da sessão
  const metrics = [
    ['Exercícios realizados', String(data.summary.exerciseCount)],
    ['Séries concluídas', String(data.summary.sets)],
    ['Repetições', String(data.summary.reps)],
    ['Carga média', data.summary.averageLoadKg == null ? '-' : `${formatNumber(data.summary.averageLoadKg)} kg`],
    ['Volume de carga', `${formatNumber(data.summary.volumeKg)} kg`],
    ['Duração', `${formatNumber(Math.round(data.summary.minutes))} min`],
  ]

  const colWidth = contentWidth / 3
  ensureSpace(26)
  for (let i = 0; i < metrics.length; i += 1) {
    const col = i % 3
    const row = Math.floor(i / 3)
    const x = PAGE_MARGIN + col * colWidth
    const y = cursorY + row * 12

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(105, 102, 118)
    doc.text(sanitizePdfText(metrics[i][0]), x, y)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(26, 22, 36)
    doc.text(sanitizePdfText(metrics[i][1]), x, y + 5)
  }
  cursorY += 25

  const primaryMuscles = data.summary.primary.length
    ? data.summary.primary.join(', ')
    : 'Nenhum grupo identificado nas séries concluídas.'
  writeWrapped(`Músculos treinados: ${primaryMuscles}`, { fontSize: 9.5, color: [65, 62, 78] })
  if (data.summary.secondary.length > 0) {
    writeWrapped(`Auxiliares: ${data.summary.secondary.join(', ')}`, { fontSize: 9, color: [100, 96, 112] })
  }

  // Exercícios e séries registradas
  drawSectionHeading('Exercícios e séries registradas')

  if (data.exercises.length === 0) {
    writeWrapped('Esta sessão não possui exercícios registrados.', { fontSize: 10, color: [100, 96, 112] })
  } else {
    for (const exercise of data.exercises) {
      const headerLabel = exercise.muscleGroup
        ? `${exercise.index}. ${exercise.name} (${exercise.muscleGroup})`
        : `${exercise.index}. ${exercise.name}`

      // Mantém título do exercício junto com pelo menos a primeira linha de série
      ensureSpace(16)
      writeWrapped(headerLabel, { fontSize: 10.5, fontStyle: 'bold', color: [26, 22, 36], lineGap: 5 })

      if (exercise.targetLabel) {
        writeWrapped(exercise.targetLabel, { x: PAGE_MARGIN + 3, width: contentWidth - 3, fontSize: 8.5, color: [110, 106, 122], lineGap: 4.4 })
      }

      if (exercise.sets.length === 0) {
        writeWrapped('Nenhuma série registrada.', { x: PAGE_MARGIN + 3, width: contentWidth - 3, fontSize: 9.5, color: [115, 110, 126], lineGap: 4.8 })
      } else {
        for (const set of exercise.sets) {
          writeWrapped(`Série ${set.setNumber}: ${set.details}`, {
            x: PAGE_MARGIN + 3,
            width: contentWidth - 3,
            fontSize: 9.5,
            color: [40, 38, 48],
            lineGap: 4.8,
          })
        }
      }
      cursorY += 2.5
    }
  }

  // Seção de cardios salvos no mesmo dia
  drawSectionHeading(`Cardios do dia (${data.dateLabel})`)

  if (data.cardios.length === 0) {
    writeWrapped('Nenhum cardio registrado neste dia.', { fontSize: 10, color: [100, 96, 112] })
  } else {
    for (const cardio of data.cardios) {
      ensureSpace(11)
      writeWrapped(`${cardio.typeLabel} · ${cardio.details}`, {
        x: PAGE_MARGIN + 2,
        width: contentWidth - 2,
        fontSize: 9.8,
        color: [36, 34, 44],
        lineGap: 5,
      })
    }
  }

  // Rodapé e paginação em todas as páginas
  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    const footerY = pageHeight - 9
    doc.setDrawColor(225, 220, 232)
    doc.setLineWidth(0.25)
    doc.line(PAGE_MARGIN, footerY - 4, pageWidth - PAGE_MARGIN, footerY - 4)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(120, 116, 132)
    doc.text(sanitizePdfText('MVP · Dados privados gerados localmente no dispositivo'), PAGE_MARGIN, footerY)
    doc.text(
      sanitizePdfText(`Página ${page} de ${pageCount}`),
      pageWidth - PAGE_MARGIN,
      footerY,
      { align: 'right' },
    )
  }

  const arrayBuffer = doc.output('arraybuffer')
  return {
    bytes: new Uint8Array(arrayBuffer),
    filename,
    pageCount,
  }
}

export function downloadPdfBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function exportWorkoutSessionPdf({ session, sets = [], cardioEntries, database = db }) {
  const resolvedCardios = cardioEntries ?? (session?.date ? await listCardio(session.date, database) : [])
  const result = await generateWorkoutPdfBytes({
    session,
    sets,
    cardioEntries: resolvedCardios,
  })
  downloadPdfBytes(result.bytes, result.filename)
  return {
    filename: result.filename,
    pageCount: result.pageCount,
    size: result.bytes.byteLength,
  }
}
