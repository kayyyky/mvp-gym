import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import DatePickerCard from '../../components/ui/DatePickerCard.jsx'
import Input from '../../components/ui/Input.jsx'
import SwipeActionRow from '../../components/ui/SwipeActionRow.jsx'
import { useToast } from '../../components/ui/toastContext.js'
import { isLocalDate, localDate } from '../../utils/date.js'
import { formatNumber } from '../../utils/validation.js'
import WorkoutTabs from './WorkoutTabs.jsx'
import { calculateCardio, cardioRequiresSpeed, deleteCardio, latestCardioWeight, listCardio, saveCardio } from './cardioService.js'
import { CARDIO_TYPES } from './tracking.js'

const empty = { kind: 'walk', minutes: '', speedKmh: '', weightKg: '' }

export default function CardioPage() {
  const [params] = useSearchParams()
  const [date, setDate] = useState(() => {
    const selectedDate = params.get('data')
    return isLocalDate(selectedDate) ? selectedDate : localDate()
  })
  const [draft, setDraft] = useState(empty)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const { showToast, showSuccess } = useToast()
  const entries = useLiveQuery(() => listCardio(date), [date], [])
  const lastWeight = useLiveQuery(() => latestCardioWeight(date), [date])
  const requiresSpeed = cardioRequiresSpeed(draft.kind)
  let preview = null
  try { preview = calculateCardio({ ...draft, weightKg: draft.weightKg || lastWeight?.weightKg }) } catch { /* Incomplete draft. */ }

  const change = (key, value) => setDraft((previous) => ({ ...previous, [key]: value }))

  function reset() {
    setDraft(empty)
    setEditingId(null)
    setMessage(null)
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      await saveCardio({ ...draft, date, id: editingId })
      reset()
      setMessage({ text: 'Cardio salvo no aparelho.' })
      showSuccess({ title: 'Cardio registrado!', subtitle: CARDIO_TYPES[draft.kind] })
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally { setBusy(false) }
  }

  async function remove(entry) {
    try {
      await deleteCardio(entry.id)
      if (editingId === entry.id) reset()
      setMessage({ text: 'Registro excluído.' })
      showToast({
        message: `${CARDIO_TYPES[entry.kind] ?? 'Cardio'} excluído.`,
        onUndo: () => saveCardio({
          date: entry.date,
          kind: entry.kind,
          minutes: entry.minutes,
          speedKmh: entry.speedKmh ?? '',
          weightKg: entry.weightKg ?? '',
        }),
      })
    } catch (error) { setMessage({ text: error.message, error: true }) }
  }

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Cardio</h1>
      <WorkoutTabs />
      <DatePickerCard
        label="Data"
        value={date}
        onChange={(next) => { setDate(next); reset() }}
      />
      <Card className="space-y-3">
        <h2 className="font-semibold">{editingId ? 'Editar cardio' : 'Registrar cardio'}</h2>
        <form className="grid gap-3" onSubmit={submit}>
          <label className="grid gap-1 text-sm font-medium">
            Atividade
            <select className="rounded-control border border-control-edge bg-surface-elevated px-3" value={draft.kind} onChange={(event) => change('kind', event.target.value)}>
              {Object.entries(CARDIO_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Input label="Tempo (min)" inputMode="decimal" value={draft.minutes} onChange={(event) => change('minutes', event.target.value)} required />
            <Input
              label={requiresSpeed ? 'Velocidade (km/h)' : 'Velocidade (km/h · opcional)'}
              inputMode="decimal"
              value={draft.speedKmh}
              onChange={(event) => change('speedKmh', event.target.value)}
              required={requiresSpeed}
            />
          </div>
          <Input label="Peso corporal (kg)" inputMode="decimal" value={draft.weightKg} placeholder={lastWeight ? String(lastWeight.weightKg).replace('.', ',') : 'Opcional para calcular calorias'} onChange={(event) => change('weightKg', event.target.value)} />
          <p className="text-xs text-muted">Estimativa de calorias ativas por MET de referência. Se deixar o peso vazio, usamos a última pesagem disponível até essa data.</p>
          <dl className="grid grid-cols-2 gap-3 rounded-control border border-border bg-surface-elevated p-3" aria-live="polite">
            <div><dt className="text-sm text-muted">Distância</dt><dd className="font-semibold tabular-nums">{preview && preview.speedKmh != null ? `${formatNumber(preview.distanceKm)} km` : '—'}</dd></div>
            <div><dt className="text-sm text-muted">Calorias ativas</dt><dd className="font-semibold tabular-nums">{preview?.activeCalories != null ? `≈ ${formatNumber(preview.activeCalories)} kcal` : '—'}</dd></div>
          </dl>
          {preview && preview.activeCalories === null && <p className="text-xs text-muted">{preview.weightKg === null ? 'Informe o peso para estimar as calorias.' : 'Velocidade fora das faixas de referência para essa atividade.'}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>Salvar cardio</Button>
            {editingId && <Button tone="secondary" disabled={busy} onClick={reset}>Cancelar edição</Button>}
          </div>
        </form>
        {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-danger' : 'text-success'}>{message.text}</p>}
      </Card>
      {entries.length > 0 && (
        <Card className="space-y-2.5">
          <h2 className="font-semibold">Cardio do dia</h2>
          <ul className="grid gap-2">
            {entries.map((entry) => (
              <li key={entry.id}>
                <SwipeActionRow
                  rounded="rounded-2xl"
                  actions={[
                    {
                      label: 'Editar',
                      icon: <Pencil size={15} aria-hidden="true" />,
                      onClick: () => {
                        setEditingId(entry.id)
                        setDraft({ ...entry, speedKmh: entry.speedKmh ?? '', weightKg: entry.weightKg ?? '' })
                        setMessage(null)
                      },
                    },
                    {
                      label: 'Excluir',
                      tone: 'danger',
                      icon: <Trash2 size={15} aria-hidden="true" />,
                      onClick: () => void remove(entry),
                    },
                  ]}
                >
                  <div className="rounded-2xl border border-border/80 bg-surface-elevated px-3.5 py-2.5 pr-5">
                    <p className="font-semibold text-text">{CARDIO_TYPES[entry.kind] ?? entry.kind}</p>
                    <p className="text-xs text-muted tabular-nums">
                      {formatNumber(entry.minutes)} min
                      {entry.speedKmh != null && ` · ${formatNumber(entry.speedKmh)} km/h · ${formatNumber(entry.distanceKm)} km`}
                      {entry.activeCalories != null && ` · ≈ ${formatNumber(entry.activeCalories)} kcal`}
                    </p>
                  </div>
                </SwipeActionRow>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted">← Deslize um cardio para editar ou excluir</p>
        </Card>
      )}
    </div>
  )
}
