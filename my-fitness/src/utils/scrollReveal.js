let sharedObserver = null

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getObserver() {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.dataset.reveal = 'visible'
            sharedObserver.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' },
    )
  }
  return sharedObserver
}

/**
 * Aplica interação leve de scroll reveal (220ms) respeitando prefers-reduced-motion.
 * Mantém conteúdo visível em SSR ou navegadores sem IntersectionObserver.
 */
export function observeScrollReveal(element) {
  if (!element) return () => {}
  const observer = getObserver()
  if (!observer || prefersReducedMotion()) {
    element.dataset.reveal = 'visible'
    return () => {}
  }

  const rect = element.getBoundingClientRect()
  const inInitialView = rect.top < window.innerHeight * 0.96

  if (inInitialView) {
    element.dataset.reveal = 'hidden'
    const frame = window.requestAnimationFrame(() => {
      element.dataset.reveal = 'visible'
    })
    return () => window.cancelAnimationFrame(frame)
  }

  element.dataset.reveal = 'hidden'
  observer.observe(element)
  return () => observer.unobserve(element)
}
