import catalog from '../../data/exercises.json'

const categoryNames = new Map(catalog.categories.map(({ id, name }) => [id, name]))
const byId = new Map()
const counts = new Map()

for (const exercise of catalog.exercises) {
  if (!exercise.id || byId.has(exercise.id) || !categoryNames.has(exercise.categoryId)) {
    throw new Error(`Exercício inválido no catálogo: ${exercise.id}`)
  }
  byId.set(exercise.id, { ...exercise, muscleGroup: categoryNames.get(exercise.categoryId) })
  counts.set(exercise.categoryId, (counts.get(exercise.categoryId) ?? 0) + 1)
}
if (categoryNames.size !== catalog.categories.length) throw new Error('Categorias duplicadas no catálogo.')

export const categories = catalog.categories.toSorted((a, b) => a.order - b.order)
  .map((category) => ({ ...category, count: counts.get(category.id) ?? 0 }))

export const getCatalogExercise = (id) => byId.get(id)

const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export function findExercises(categoryId = '', search = '', custom = []) {
  const query = normalize(search)
  return [...byId.values(), ...custom.filter(({ archived }) => !archived)].filter((exercise) => (
    (!categoryId || (exercise.categoryId ?? 'personalizados') === categoryId) && normalize(exercise.name).includes(query)
  ))
}
