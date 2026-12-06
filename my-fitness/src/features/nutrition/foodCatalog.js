import catalog from '../../data/foods-catalog.json'
import { numberInput } from '../../utils/validation.js'

// TACO, 4ª edição, NEPA/Unicamp (2011), Tabela 1. Valores por 100 g de parte comestível.
export const TACO_SOURCE = 'https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf'
// TBCA — Tabela Brasileira de Composição de Alimentos, FCF/USP · FoRC. Valores por 100 g.
export const TBCA_SOURCE = 'https://www.tbca.net.br/'

const normalize = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[-–,/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const { sources, categories, items } = catalog

const foods = items.map(([id, name, calories, carbsG, proteinG, fatG, fiberG, categoryIdx, sourceIdx]) => {
  const category = categories[categoryIdx] ?? 'Outros'
  const source = sources[sourceIdx] ?? 'TACO'
  const searchName = normalize(name)
  const searchText = `${searchName} ${normalize(category)} ${source.toLowerCase()}`
  return { id, name, calories, carbsG, proteinG, fatG, fiberG, category, source, searchName, searchText }
})

const byId = new Map(foods.map((food) => [food.id, food]))

export const CATALOG_STATS = {
  total: foods.length,
  taco: foods.filter((food) => food.source === 'TACO').length,
  tbca: foods.filter((food) => food.source === 'TBCA').length,
}

export const findCatalogFood = (id) => byId.get(id)

export function searchFoodCatalog(query = '', { source = 'all', limit } = {}) {
  const normalizedQuery = normalize(query)
  const terms = normalizedQuery ? normalizedQuery.split(' ') : []
  const sourceFilter = source && source !== 'all' ? source.toUpperCase() : null

  const matches = foods.filter((food) => {
    if (sourceFilter && food.source !== sourceFilter) return false
    if (terms.length === 0) return true
    return terms.every((term) => food.searchText.includes(term))
  })

  if (terms.length > 0) {
    matches.sort((a, b) => {
      const aStarts = a.searchName.startsWith(normalizedQuery) ? 0 : 1
      const bStarts = b.searchName.startsWith(normalizedQuery) ? 0 : 1
      if (aStarts !== bStarts) return aStarts - bStarts

      const aWordStarts = a.searchName.startsWith(terms[0]) ? 0 : 1
      const bWordStarts = b.searchName.startsWith(terms[0]) ? 0 : 1
      if (aWordStarts !== bWordStarts) return aWordStarts - bWordStarts

      const aSource = a.source === 'TACO' ? 0 : 1
      const bSource = b.source === 'TACO' ? 0 : 1
      if (aSource !== bSource) return aSource - bSource

      return a.name.length - b.name.length
    })
  }

  return typeof limit === 'number' ? matches.slice(0, limit) : matches
}

export function foodFromCatalog(catalogId, grams) {
  const food = findCatalogFood(catalogId)
  if (!food) throw new Error('Escolha um alimento do catálogo.')
  const quantity = numberInput(grams, 'Porção em gramas', { min: 0.01, decimals: 2 })
  const scaled = (value) => Math.round(value * quantity) / 100
  return {
    catalogId, name: food.name, quantity, unit: 'g',
    calories: scaled(food.calories), carbsG: scaled(food.carbsG),
    proteinG: scaled(food.proteinG), fatG: scaled(food.fatG),
  }
}
