import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { createDatabase } from '../src/db/database.js'
import { CATALOG_STATS, findCatalogFood, foodFromCatalog, searchFoodCatalog } from '../src/features/nutrition/foodCatalog.js'
import { copyFoodEntry, saveFoodEntry } from '../src/features/nutrition/nutritionService.js'

it('busca sem acentos e ajusta todos os macros pela porção em gramas', () => {
  expect(searchFoodCatalog('FEIJAO CARIOCA').map(({ id }) => id)).toContain('taco-561')
  expect(foodFromCatalog('taco-3', '150,5')).toEqual({ catalogId: 'taco-3', name: 'Arroz branco cozido (tipo 1)', quantity: 150.5, unit: 'g', calories: 192.64, proteinG: 3.76, carbsG: 42.29, fatG: 0.3 })
  expect(() => foodFromCatalog('taco-3', 0)).toThrow()
})

it('inclui a base completa da TACO-UNICAMP e da TBCA-USP com filtro por fonte', () => {
  expect(CATALOG_STATS.taco).toBeGreaterThanOrEqual(590)
  expect(CATALOG_STATS.tbca).toBeGreaterThanOrEqual(5500)
  expect(CATALOG_STATS.total).toBe(CATALOG_STATS.taco + CATALOG_STATS.tbca)

  const tacoOnly = searchFoodCatalog('aveia', { source: 'TACO' })
  const tbcaOnly = searchFoodCatalog('aveia', { source: 'TBCA' })
  expect(tacoOnly.length).toBeGreaterThan(0)
  expect(tbcaOnly.length).toBeGreaterThan(0)
  expect(tacoOnly.every((item) => item.source === 'TACO')).toBe(true)
  expect(tbcaOnly.every((item) => item.source === 'TBCA')).toBe(true)

  const tbcaSample = findCatalogFood(tbcaOnly[0].id)
  expect(tbcaSample.category).toBeTruthy()
  expect(foodFromCatalog(tbcaSample.id, 100).calories).toBe(tbcaSample.calories)
})

it('salva, edita e copia um alimento do catálogo como valores da porção', async () => {
  const database = createDatabase(`catalog-${crypto.randomUUID()}`)
  try {
    const saved = await saveFoodEntry({ catalogId: 'taco-3', quantity: 100, date: '2026-12-05', mealType: 'lunch' }, database)
    expect(saved.calories).toBe(128)
    const edited = await saveFoodEntry({ ...saved, quantity: 200 }, database)
    expect(edited).toMatchObject({ id: saved.id, catalogId: 'taco-3', calories: 256, carbsG: 56.2 })
    const copied = await copyFoodEntry(edited.id, '2026-12-06', database)
    expect(copied).toMatchObject({ catalogId: 'taco-3', quantity: 200, calories: 256 })
  } finally { await database.delete() }
})
