export const CARDIO_TYPES = { walk: 'Caminhada', run: 'Corrida' }

export const TRACKING_MODES = {
  'reps-load': 'Repetições e carga',
  duration: 'Duração',
  distance: 'Distância',
  'duration-distance': 'Duração e distância',
}

export function trackingFields(mode = 'reps-load') {
  if (mode === 'distance') return { reps: false, duration: false, distance: true }
  if (mode === 'duration') return { reps: false, duration: true, distance: false }
  if (mode === 'duration-distance') return { reps: false, duration: true, distance: true }
  return { reps: true, duration: false, distance: false }
}

export function summarizeSet(set) {
  return [
    set.reps != null && `${set.reps} reps`,
    set.durationSeconds != null && `${set.durationSeconds} s`,
    set.distanceMeters != null && `${set.distanceMeters} m`,
    set.weightKg === 0 && 'Peso corporal (0 kg)',
    set.weightKg > 0 && `${set.weightKg} kg`,
  ].filter(Boolean).join(' · ') || 'Sem medidas'
}
