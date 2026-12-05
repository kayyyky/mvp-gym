import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '../src/app/AppRouter.jsx'

describe('navegação principal', () => {
  it('mostra quatro abas e mantém Ajustes acessível fora da barra', () => {
    const html = renderToStaticMarkup(<MemoryRouter><AppRoutes /></MemoryRouter>)
    const nav = html.match(/<nav\b[^>]*aria-label="Navegação principal"[^>]*>(.*?)<\/nav>/s)[1]
    expect(nav.match(/<a\b/g)).toHaveLength(4)
    expect(nav).not.toContain('href="/ajustes"')
    expect(html).toMatch(/<a\b[^>]*aria-label="Ajustes"[^>]*href="\/ajustes"/)
  })

  it.each([
    ['/', 'Início'],
    ['/treinos', 'Treinos'],
    ['/dieta', 'Dieta'],
    ['/evolucao', 'Evolução'],
    ['/ajustes', 'Ajustes'],
  ])('renderiza %s e identifica a aba atual', (path, title) => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(html).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`))
    expect(html).toContain('aria-label="Navegação principal"')
    const shellNavigation = path === '/ajustes'
      ? html.match(/<header\b[^>]*>.*?<\/header>/s)[0]
      : html.match(/<nav\b[^>]*aria-label="Navegação principal"[^>]*>.*?<\/nav>/s)[0]
    const activeLinks = [...shellNavigation.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)]
    expect(activeLinks).toHaveLength(1)
    expect(activeLinks[0][0]).toContain(`href="${path}"`)
  })
})
