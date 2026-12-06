import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import { formatNumber } from '../../utils/validation.js'
import { findCatalogFood, foodFromCatalog, searchFoodCatalog, TACO_SOURCE } from './foodCatalog.js'

export default function CatalogFoodFields({ foodId, quantity, onFood, onQuantity }) {
  const [search, setSearch] = useState('')
  const food = findCatalogFood(foodId)
  const results = food ? [] : searchFoodCatalog(search)
  let portion = null
  if (food) {
    try { portion = foodFromCatalog(foodId, quantity) } catch { /* Show totals after entering a valid portion. */ }
  }

  return (
    <div className="grid gap-3">
      {food ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{food.name}</p>
            <Button tone="secondary" onClick={() => onFood('')}>Trocar alimento</Button>
          </div>
          <Input label="Porção (g)" inputMode="decimal" value={quantity} onChange={(event) => onQuantity(event.target.value)} required />
          {portion && (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-control border border-border bg-surface-elevated p-3 text-sm" aria-live="polite">
              {[
                ['Calorias', portion.calories, 'kcal'], ['Carboidratos', portion.carbsG, 'g'],
                ['Proteínas', portion.proteinG, 'g'], ['Gorduras', portion.fatG, 'g'],
              ].map(([label, value, unit]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-semibold tabular-nums">{formatNumber(value)} {unit}</dd></div>)}
            </dl>
          )}
        </>
      ) : (
        <>
          <Input label="Buscar no catálogo" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-control border border-border">
            {results.map((item) => (
              <li key={item.id}>
                <button type="button" className="block w-full px-3 py-2 text-left hover:bg-surface-elevated" onClick={() => onFood(item.id)}>
                  <span className="block font-medium">{item.name}</span>
                  <span className="block text-xs text-muted">{item.calories} kcal · {formatNumber(item.carbsG)} g de carboidratos por 100 g</span>
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-3 py-2 text-sm text-muted">Nenhum alimento encontrado. Você pode preencher manualmente.</li>}
          </ul>
        </>
      )}
      <a className="inline-flex items-center text-xs text-muted underline" href={TACO_SOURCE} target="_blank" rel="noreferrer">Fonte dos valores: TACO, 4ª edição · NEPA/Unicamp</a>
    </div>
  )
}
