import 'fake-indexeddb/auto'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import NutritionPage from '../src/features/nutrition/NutritionPage.jsx'

describe('Cards de refeições em NutritionPage', () => {
  it('inicia todos os cards de refeições fechados exibindo apenas resumo no cabeçalho', () => {
    const html = renderToStaticMarkup(<NutritionPage />)

    expect(html).toContain('Café da manhã')
    expect(html).toContain('Almoço')
    expect(html).toContain('Lanche')
    expect(html).toContain('Jantar')
    expect(html).toContain('Outros')
    expect([...html.matchAll(/aria-expanded="false"/g)]).toHaveLength(5)
    expect(html).not.toContain('Adicionar alimento')
  })
})
