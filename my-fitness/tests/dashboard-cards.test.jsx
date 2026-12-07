import 'fake-indexeddb/auto'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import DashboardPage from '../src/features/dashboard/DashboardPage.jsx'

describe('DashboardPage — cards separados de Treino e Cardio', () => {
  it('renderiza Treino e Cardio em dois cards glass lado a lado', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(html).toContain('aria-label="Treino e Cardio"')
    expect(html).toContain('grid-cols-2')
    expect(html).toContain('Treino')
    expect(html).toContain('Cardio')
    expect([...html.matchAll(/royal-glass/g)].length).toBeGreaterThanOrEqual(2)
  })
})
