import rows from '../../data/foods-taco.json'
import { numberInput } from '../../utils/validation.js'

// TACO, 4ª edição, NEPA/Unicamp (2011), Tabela 1. Valores por 100 g de parte comestível.
export const TACO_SOURCE = 'https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf'

const foods = rows.map(([code, name, calories, carbsG, proteinG, fatG]) => ({ id: `taco-${code}`, name, calories, carbsG, proteinG, fatG }))
const byId = new Map(foods.map((food) => [food.id, food]))
const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-–]/g, ' ').trim()

export const findCatalogFood = (id) => byId.get(id)

export function searchFoodCatalog(query = '') {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  return foods.filter(({ name }) => terms.every((term) => normalize(name).includes(term)))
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
