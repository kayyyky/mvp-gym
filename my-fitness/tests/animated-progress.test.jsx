import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AnimatedProgressBar, AnimatedProgressRing } from '../src/components/ui/AnimatedProgress.jsx'
import NutritionSummary from '../src/features/nutrition/NutritionSummary.jsx'
import RestTimer from '../src/features/workouts/RestTimer.jsx'

describe('Animated Progress — barras, círculos e timer', () => {
  it('limita o valor exibido entre 0 e max na barra de progresso', () => {
    const low = renderToStaticMarkup(<AnimatedProgressBar value={-10} max={100} label="Baixo" />)
    const high = renderToStaticMarkup(<AnimatedProgressBar value={250} max={100} label="Alto" />)
    expect(low).toContain('aria-valuenow="0"')
    expect(high).toContain('aria-valuenow="100"')
  })

  it('renderiza AnimatedProgressBar acessível com role progressbar', () => {
    const html = renderToStaticMarkup(
      <AnimatedProgressBar value={6} max={12} label="Progresso do treino" tone="primary" />,
    )
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('aria-label="Progresso do treino"')
    expect(html).toContain('aria-valuenow="6"')
    expect(html).toContain('aria-valuemax="12"')
  })

  it('renderiza AnimatedProgressRing com SVG, stroke-dasharray e conteúdo central', () => {
    const html = renderToStaticMarkup(
      <AnimatedProgressRing value={75} max={100} nativeProgressLabel="Meta de peso">
        <span>75%</span>
      </AnimatedProgressRing>,
    )
    expect(html).toContain('aria-label="Meta de peso"')
    expect(html).toContain('stroke-dasharray')
    expect(html).toContain('75%')
  })

  it('exibe barras animadas de macronutrientes e anel calórico em NutritionSummary', () => {
    const totals = { calories: 1500, proteinG: 120, carbsG: 160, fatG: 45, incomplete: {} }
    const goals = { calorieGoal: 2000, proteinGoal: 150, carbsGoal: 220, fatGoal: 60 }
    const html = renderToStaticMarkup(<NutritionSummary title="Alimentação" totals={totals} goals={goals} />)

    expect(html).toContain('aria-label="Progresso da meta calórica"')
    expect(html).toContain('linearGradient')
    expect(html).toContain('rgba(231, 199, 125, 0.24)')
    expect(html).toContain('aria-label="Progresso de proteínas"')
    expect(html).toContain('aria-label="Progresso de carboidratos"')
    expect(html).toContain('aria-label="Progresso de gorduras"')
    expect(html).toContain('75%')
  })

  it('renderiza anel com degradê dourado opaco e ordem dos controles no RestTimer sem barra horizontal', () => {
    const html = renderToStaticMarkup(<RestTimer sessionId="sessao-anim" defaultSeconds={90} fullScreen />)

    expect(html).toContain('var(--color-primary, #E7C77D)')
    expect(html).toContain('linearGradient')
    expect(html).toContain('rgba(231, 199, 125, 0.24)')
    expect(html).toContain('stroke-dasharray')
    expect(html).not.toContain('Progresso do descanso')
    expect(html).not.toContain('role="progressbar"')

    const idxTimer = html.indexOf('role="timer"')
    const idxPresets = html.indexOf('60s')
    const idxMinus = html.indexOf('-15s')
    const idxSkip = html.indexOf('Pular descanso')
    const idxPlus = html.indexOf('+15s')
    expect(idxTimer).toBeGreaterThan(-1)
    expect(idxPresets).toBeGreaterThan(idxTimer)
    expect(idxMinus).toBeGreaterThan(idxPresets)
    expect(idxSkip).toBeGreaterThan(idxMinus)
    expect(idxPlus).toBeGreaterThan(idxSkip)
  })
})
