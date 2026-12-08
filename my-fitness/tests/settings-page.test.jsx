import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '../src/app/AppRouter.jsx'
import ErrorBoundary from '../src/components/ui/ErrorBoundary.jsx'

describe('SettingsPage e ErrorBoundary', () => {
  it('renderiza Ajustes com Metas, Aparência e Backup local de forma síncrona sem Suspense lazy', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/ajustes']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(html).toContain('Ajustes')
    expect(html).toContain('Metas pessoais e TMB')
    expect(html).toContain('Aparência')
    expect(html).toContain('Temas')
    expect(html).toContain('aria-label="Temas do aplicativo"')
    expect(html).toContain('Roxo')
    expect(html).toContain('Preto')
    expect(html).toContain('Claro')
    expect(html).toContain('Reduzir transparência')
    expect(html).toContain('Backup local')
    expect(html).toContain('Exportar backup atual')
    expect(html).not.toContain('Carregando backup')
  })

  it('renderiza a tela de recuperação do ErrorBoundary quando hasError está ativo', () => {
    const instance = new ErrorBoundary({ children: null })
    expect(ErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true })
    instance.state = { hasError: true }
    const html = renderToStaticMarkup(instance.render())

    expect(html).toContain('Ops, algo travou nesta tela')
    expect(html).toContain('Recarregar aplicativo')
  })
})
