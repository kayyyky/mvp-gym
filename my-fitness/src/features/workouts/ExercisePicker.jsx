import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import { categories, findExercises } from './exerciseCatalog.js'

export default function ExercisePicker({ custom, items, onConfirm, onCancel }) {
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [confirmedDuplicates, setConfirmedDuplicates] = useState(false)
  const matches = findExercises(category, search, custom)
  const duplicates = selected.filter((id) => items.some((item) => item.exerciseId === id))

  function toggle(id) {
    setConfirmedDuplicates(false)
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  }

  return (
    <Card className="grid gap-3" aria-label="Seletor de exercícios">
      <h3 className="font-semibold">Biblioteca de exercícios</h3>
      <label className="grid gap-1 text-sm font-medium">
        Categoria
        <select className="rounded-control border border-border bg-surface-elevated px-3" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">Todas as categorias</option>
          {categories.map(({ id, name, count }) => <option key={id} value={id}>{name} ({count})</option>)}
          {custom.some(({ archived }) => !archived) && <option value="personalizados">Personalizados ({custom.filter(({ archived }) => !archived).length})</option>}
        </select>
      </label>
      <Input label="Buscar por nome" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      <ul className="max-h-96 divide-y divide-border overflow-y-auto">
        {matches.map((exercise) => (
          <li key={exercise.id}>
            <label className="flex cursor-pointer items-start gap-3 py-2">
              <input className="w-5 shrink-0 accent-primary" type="checkbox" checked={selected.includes(exercise.id)} onChange={() => toggle(exercise.id)} />
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">{exercise.name}</span>
                <span className="block text-muted">{[exercise.muscleGroup, exercise.equipment].filter(Boolean).join(' · ')}</span>
                {exercise.primaryMuscles?.length > 0 && <span className="block text-muted">Primários: {exercise.primaryMuscles.join(', ')}</span>}
                {exercise.secondaryMuscles && <span className="block text-muted">Secundários: {exercise.secondaryMuscles.join(', ') || '—'}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {matches.length === 0 && <p className="text-sm text-muted">Nenhum exercício encontrado.</p>}
      {duplicates.length > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={confirmedDuplicates} onChange={(event) => setConfirmedDuplicates(event.target.checked)} />
          Confirmar repetição de {duplicates.length} exercício(s) já na ficha
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!selected.length || (duplicates.length > 0 && !confirmedDuplicates)} onClick={() => onConfirm(selected)}>Adicionar selecionados ({selected.length})</Button>
        <Button tone="secondary" onClick={onCancel}>Cancelar seleção</Button>
      </div>
    </Card>
  )
}
