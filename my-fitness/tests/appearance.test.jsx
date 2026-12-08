import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import NutritionSummary from '../src/features/nutrition/NutritionSummary.jsx'
import { loadThemePreference, readThemePreference, setThemePreference } from '../src/features/settings/themePreference.js'
import { loadTransparencyPreference, readTransparencyPreference, setTransparencyPreference } from '../src/features/settings/transparencyPreference.js'

afterEach(() => vi.unstubAllGlobals())

it('persiste e reaplica o tema escolhido (Roxo / Claro) e atualiza theme-color', () => {
  const documentElement = { dataset: {} }
  const values = new Map()
  let metaContent = '#10091b'
  const meta = { setAttribute: (_name, value) => { metaContent = value } }
  vi.stubGlobal('document', { documentElement, querySelector: () => meta })
  vi.stubGlobal('localStorage', { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) })

  setThemePreference('preto')
  expect(readThemePreference()).toBe('preto')
  expect(documentElement.dataset.theme).toBe('preto')
  expect(metaContent).toBe('#050507')

  setThemePreference('claro')
  expect(readThemePreference()).toBe('claro')
  expect(documentElement.dataset.theme).toBe('claro')
  expect(metaContent).toBe('#faf8ff')

  delete documentElement.dataset.theme
  expect(loadThemePreference()).toBe('claro')
  expect(readThemePreference()).toBe('claro')

  setThemePreference('invalido')
  expect(readThemePreference()).toBe('roxo')
  expect(metaContent).toBe('#10091b')
})

it('reaplica a preferência de transparência ao iniciar', () => {
  const documentElement = { dataset: {} }
  const values = new Map()
  vi.stubGlobal('document', { documentElement })
  vi.stubGlobal('localStorage', { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) })

  setTransparencyPreference(true)
  delete documentElement.dataset.reduceTransparency
  loadTransparencyPreference()

  expect(readTransparencyPreference()).toBe(true)
  setTransparencyPreference(false)
  expect(readTransparencyPreference()).toBe(false)
})

it('mostra a meta calórica para leitor de tela e informa o excesso', () => {
  const totals = { calories: 2100, proteinG: 60, carbsG: 170, fatG: 50, incomplete: {} }
  const html = renderToStaticMarkup(<NutritionSummary title="Alimentação" totals={totals} goals={{ calorieGoal: 2000 }} />)
  expect(html).toMatch(/<progress[^>]*aria-label="Progresso da meta calórica"[^>]*value="2000"[^>]*max="2000"/)
  expect(html).toContain('100 kcal acima da meta')
})
