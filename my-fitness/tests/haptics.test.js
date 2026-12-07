import { afterEach, describe, expect, it, vi } from 'vitest'
import { haptic } from '../src/utils/haptics.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('feedback tátil (haptics)', () => {
  it('não lança erro fora do navegador (SSR)', () => {
    expect(() => haptic('light')).not.toThrow()
    expect(() => haptic('success')).not.toThrow()
  })

  it('usa navigator.vibrate com padrões distintos por estilo quando disponível', () => {
    const vibrate = vi.fn()
    vi.stubGlobal('window', {})
    vi.stubGlobal('navigator', { vibrate })

    haptic('light')
    haptic('medium')
    haptic('success')
    haptic('warning')

    expect(vibrate).toHaveBeenNthCalledWith(1, 10)
    expect(vibrate).toHaveBeenNthCalledWith(2, 18)
    expect(vibrate).toHaveBeenNthCalledWith(3, [14, 42, 24])
    expect(vibrate).toHaveBeenNthCalledWith(4, [24, 36, 24])
  })
})
