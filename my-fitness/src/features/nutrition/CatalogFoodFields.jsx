import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import { formatNumber } from '../../utils/validation.js'
import {
  CATALOG_STATS,
  findCatalogFood,
  foodFromCatalog,
  searchFoodCatalog,
  TACO_SOURCE,
  TBCA_SOURCE,
} from './foodCatalog.js'

const PAGE_SIZE = 40

const SOURCE_FILTERS = [
  ['all', `Todas (${CATALOG_STATS.total.toLocaleString('pt-BR')})`],
  ['TACO', `TACO (${CATALOG_STATS.taco.toLocaleString('pt-BR')})`],
  ['TBCA', `TBCA (${CATALOG_STATS.tbca.toLocaleString('pt-BR')})`],
]

export default function CatalogFoodFields({ foodId, quantity, onFood, onQuantity }) {
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('all')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const food = findCatalogFood(foodId)
  const results = food ? [] : searchFoodCatalog(search, { source })
  const visibleResults = results.slice(0, visibleCount)

  let portion = null
  let portionFiber = null
  if (food) {
    try {
      portion = foodFromCatalog(foodId, quantity)
      portionFiber = Math.round((food.fiberG ?? 0) * portion.quantity) / 100
    } catch { /* Show totals after entering a valid portion. */ }
  }

  return (
    <div className="grid gap-3">
      {food ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{food.name}</p>
              <p className="text-xs text-muted">{food.category} · {food.source}</p>
            </div>
            <Button tone="secondary" onClick={() => onFood('')}>Trocar alimento</Button>
          </div>
          <Input label="Porção (g)" inputMode="decimal" value={quantity} onChange={(event) => onQuantity(event.target.value)} required />
          {portion && (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-control border border-border bg-surface-elevated p-3 text-sm" aria-live="polite">
              {[
                ['Calorias', portion.calories, 'kcal'],
                ['Carboidratos', portion.carbsG, 'g'],
                ['Proteínas', portion.proteinG, 'g'],
                ['Gorduras', portion.fatG, 'g'],
                ...(portionFiber !== null ? [['Fibras', portionFiber, 'g']] : []),
              ].map(([label, value, unit]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-semibold tabular-nums">{formatNumber(value)} {unit}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      ) : (
        <>
          <Input
            label="Buscar no catálogo (TACO + TBCA)"
            type="search"
            placeholder="Ex.: frango, arroz, whey, banana, aveia…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setVisibleCount(PAGE_SIZE)
            }}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar tabela nutricional">
            {SOURCE_FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={source === key}
                onClick={() => {
                  setSource(key)
                  setVisibleCount(PAGE_SIZE)
                }}
                className="royal-choice px-3 py-1.5 text-xs font-medium"
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted tabular-nums">
            {results.length === 0
              ? 'Nenhum resultado'
              : `Mostrando ${visibleResults.length} de ${results.length.toLocaleString('pt-BR')} alimentos`}
          </p>
          <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-control border border-border">
            {visibleResults.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left hover:bg-surface-elevated"
                  onClick={() => onFood(item.id)}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-medium text-text">{item.name}</span>
                    <span className="shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {item.source}
                    </span>
                  </span>
                  <span className="block text-xs text-muted tabular-nums">
                    {item.calories} kcal · P {formatNumber(item.proteinG)}g · C {formatNumber(item.carbsG)}g · G {formatNumber(item.fatG)}g (100g)
                  </span>
                </button>
              </li>
            ))}
            {results.length > visibleCount && (
              <li className="p-2">
                <Button
                  tone="secondary"
                  className="w-full rounded-full text-xs"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                >
                  Mostrar mais alimentos ({(results.length - visibleCount).toLocaleString('pt-BR')} restantes)
                </Button>
              </li>
            )}
            {results.length === 0 && (
              <li className="px-3 py-2 text-sm text-muted">
                Nenhum alimento encontrado. Você pode preencher manualmente.
              </li>
            )}
          </ul>
        </>
      )}
      <p className="text-xs text-muted">
        Fontes por 100 g:{' '}
        <a className="underline" href={TACO_SOURCE} target="_blank" rel="noreferrer">TACO 4ª ed. (NEPA/Unicamp)</a>
        {' e '}
        <a className="underline" href={TBCA_SOURCE} target="_blank" rel="noreferrer">TBCA (FCF/USP)</a>.
      </p>
    </div>
  )
}
