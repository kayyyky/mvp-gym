import { useEffect, useState } from 'react'

/**
 * Mantém o Skeleton Load visível por um breve tempo mínimo (~280ms) na montagem inicial
 * no navegador para dar transição fluida mesmo com leitura instantânea do IndexedDB.
 */
export function useInitialSkeleton(isLoaded, minDurationMs = 280) {
  const [minElapsed, setMinElapsed] = useState(() => typeof window === 'undefined')

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const timer = window.setTimeout(() => setMinElapsed(true), minDurationMs)
    return () => window.clearTimeout(timer)
  }, [minDurationMs])

  if (typeof window === 'undefined') return !isLoaded
  return !isLoaded || !minElapsed
}
