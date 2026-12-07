import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Copy, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import ExpandableCard from '../../components/ui/ExpandableCard.jsx'
import Input from '../../components/ui/Input.jsx'
import SwipeActionRow from '../../components/ui/SwipeActionRow.jsx'
import { useToast } from '../../components/ui/toastContext.js'
import { db } from '../../db/database.js'
import { SETTINGS_ID } from '../../db/seed.js'
import { localDate, shiftDate } from '../../utils/date.js'
import { sumNutrition } from '../../utils/nutrition.js'
import { formatNumber } from '../../utils/validation.js'
import FoodEntryForm from './FoodEntryForm.jsx'
import NutritionSummary from './NutritionSummary.jsx'
import { copyFoodEntry, deleteFoodEntry, listFoodEntries, meals, saveFoodEntry, units } from './nutritionService.js'

export default function NutritionPage() {
  const [date, setDate] = useState(() => localDate())
  const [expandedMeals, setExpandedMeals] = useState({})
  const [editor, setEditor] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const { showToast } = useToast()
  const entries = useLiveQuery(() => listFoodEntries(date), [date], [])
  const goals = useLiveQuery(() => db.settings.get(SETTINGS_ID))

  function changeDate(nextDate) {
    if (!nextDate) return
    setDate(nextDate)
    setExpandedMeals({})
    setEditor(null)
    setError('')
    setNotice('')
  }

  async function mutate(action, successMessage) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setEditor(null)
      setNotice(successMessage)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">Dieta</h1>
      <div className="grid grid-cols-[auto_1fr_auto] items-end gap-2">
        <Button tone="secondary" aria-label="Dia anterior" onClick={() => changeDate(shiftDate(date, -1))}><ChevronLeft size={18} /></Button>
        <Input type="date" label="Data do diário" value={date} onChange={(event) => changeDate(event.target.value)} />
        <Button tone="secondary" aria-label="Dia seguinte" onClick={() => changeDate(shiftDate(date, 1))}><ChevronRight size={18} /></Button>
      </div>
      <NutritionSummary title="Resumo do dia" totals={sumNutrition(entries)} goals={goals} />
      {error && <p role="alert" className="text-danger">{error}</p>}
      {notice && <p role="status" className="text-sm text-success">{notice}</p>}
      {Object.entries(meals).map(([mealType, label]) => {
        const mealEntries = entries.filter((entry) => entry.mealType === mealType)
        const mealTotals = sumNutrition(mealEntries)
        const isOpen = Boolean(expandedMeals[mealType]) || editor?.mealType === mealType
        const subtitle = mealEntries.length === 0
          ? 'Nenhum alimento registrado'
          : `${mealEntries.length} ${mealEntries.length === 1 ? 'alimento' : 'alimentos'} · P ${formatNumber(mealTotals.proteinG)}g · C ${formatNumber(mealTotals.carbsG)}g · G ${formatNumber(mealTotals.fatG)}g`

        return (
          <ExpandableCard
            key={mealType}
            title={label}
            subtitle={subtitle}
            badge={
              <span className="rounded-full border border-border/80 bg-surface-elevated px-2.5 py-0.5 text-xs font-medium text-primary tabular-nums">
                {formatNumber(mealTotals.calories)} kcal
              </span>
            }
            open={isOpen}
            onToggle={(next) => {
              setExpandedMeals((prev) => ({ ...prev, [mealType]: next }))
              if (!next && editor?.mealType === mealType) setEditor(null)
            }}
          >
            {mealEntries.length > 0 ? (
              <div className="grid gap-2">
                <ul className="grid gap-2">
                  {mealEntries.map((entry) => (
                    <li key={entry.id}>
                      <SwipeActionRow
                        rounded="rounded-2xl"
                        actions={[
                          {
                            label: 'Editar',
                            icon: <Pencil size={15} aria-hidden="true" />,
                            onClick: () => setEditor({ mealType, entry }),
                          },
                          {
                            label: 'Copiar',
                            tone: 'secondary',
                            icon: <Copy size={15} aria-hidden="true" />,
                            onClick: () => setEditor({ mealType, entry, copy: true }),
                          },
                          {
                            label: 'Excluir',
                            tone: 'danger',
                            icon: <Trash2 size={15} aria-hidden="true" />,
                            onClick: () => {
                              if (busy) return
                              void mutate(async () => {
                                await deleteFoodEntry(entry.id)
                                showToast({
                                  message: `"${entry.name}" excluído.`,
                                  onUndo: () => saveFoodEntry({
                                    date: entry.date,
                                    mealType: entry.mealType,
                                    name: entry.name,
                                    quantity: entry.quantity,
                                    unit: entry.unit,
                                    calories: entry.calories,
                                    proteinG: entry.proteinG,
                                    carbsG: entry.carbsG,
                                    fatG: entry.fatG,
                                  }),
                                })
                              }, 'Alimento excluído.')
                            },
                          },
                        ]}
                      >
                        <div className="rounded-2xl border border-border/80 bg-surface-elevated px-3.5 py-2.5 pr-5">
                          <p className="font-medium text-text">{entry.name}</p>
                          <p className="text-xs text-muted tabular-nums">
                            {formatNumber(entry.quantity)} {units[entry.unit]} · {formatNumber(entry.calories)} kcal
                          </p>
                        </div>
                      </SwipeActionRow>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-muted">← Deslize um item para editar, copiar ou excluir</p>
              </div>
            ) : (
              <p className="text-sm text-muted">Nenhum alimento registrado nesta refeição.</p>
            )}
            {editor?.mealType === mealType ? (
              editor.copy ? (
                <form className="grid gap-2" onSubmit={(event) => {
                  event.preventDefault()
                  const destination = new FormData(event.currentTarget).get('destination')
                  void mutate(() => copyFoodEntry(editor.entry.id, destination), 'Alimento copiado.')
                }}>
                  <Input label="Copiar para" name="destination" type="date" defaultValue={localDate()} required />
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={busy}>Confirmar cópia</Button>
                    <Button tone="secondary" onClick={() => setEditor(null)} disabled={busy}>Cancelar</Button>
                  </div>
                </form>
              ) : <FoodEntryForm key={editor.entry?.id ?? 'new'} entry={editor.entry} date={date} mealType={mealType} onClose={() => setEditor(null)} />
            ) : <Button tone="secondary" onClick={() => setEditor({ mealType })}>Adicionar alimento</Button>}
          </ExpandableCard>
        )
      })}
    </div>
  )
}
