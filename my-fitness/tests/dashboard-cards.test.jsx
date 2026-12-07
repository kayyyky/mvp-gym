import 'fake-indexeddb/auto'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import DatePickerCard from '../src/components/ui/DatePickerCard.jsx'
import DashboardPage from '../src/features/dashboard/DashboardPage.jsx'
import { formatDateLong } from '../src/utils/date.js'

describe('DashboardPage — cards separados de Treino e Cardio e seletor de data', () => {
  it('renderiza Treino e Cardio em dois cards glass lado a lado sem glow interno', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(html).toContain('Data do resumo')
    expect(html).toContain('aria-label="Treino e Cardio"')
    expect(html).toContain('grid-cols-2')
    expect(html).toContain('Alimentação')
    expect(html).toContain('Treino')
    expect(html).toContain('Cardio')
    expect(html).toContain('Último peso')
    expect([...html.matchAll(/royal-glass/g)].length).toBeGreaterThanOrEqual(5)
    expect(html).not.toContain('radial-gradient')
  })

  it('renderiza DatePickerCard com ícone de calendário e data por extenso', () => {
    expect(formatDateLong('2026-12-06')).toBe('6 de dezembro de 2026')
    const html = renderToStaticMarkup(
      <DatePickerCard label="Data do resumo" value="2026-12-06" onChange={() => {}} />,
    )
    expect(html).toContain('rounded-card')
    expect(html).toContain('lucide-calendar')
    expect(html).toContain('6 de dezembro de 2026')
    expect(html).toContain('type="date"')
  })
})
