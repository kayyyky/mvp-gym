import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

/**
 * Camadas de luz ambiente Royal Liquid Glass com Parallax (Motion useScroll + useTransform).
 * Cada camada se move em velocidade diferente durante a rolagem, criando profundidade real em 60fps.
 */
export default function AmbientParallax() {
  const prefersReduced = useReducedMotion()
  const { scrollY } = useScroll()
  const smoothY = useSpring(scrollY, { stiffness: 120, damping: 24, mass: 0.4 })

  const topOrbY = useTransform(smoothY, [0, 1200], [0, -170])
  const midOrbY = useTransform(smoothY, [0, 1200], [0, 140])
  const goldOrbY = useTransform(smoothY, [0, 1200], [0, -110])

  if (prefersReduced) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Camada 1 — luz violeta superior direita (move mais rápido para cima) */}
      <motion.div
        style={{ y: topOrbY }}
        className="absolute -top-24 -right-24 h-80 w-80 rounded-full opacity-55 blur-3xl will-change-transform"
        initial={false}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(126, 63, 184, 0.72) 0%, rgba(95, 48, 139, 0.25) 45%, transparent 72%)',
          }}
        />
      </motion.div>

      {/* Camada 2 — profundidade roxa intermediária à esquerda (move para baixo criando paralaxe cruzada) */}
      <motion.div
        style={{ y: midOrbY }}
        className="absolute top-[36%] -left-28 h-96 w-96 rounded-full opacity-50 blur-3xl will-change-transform"
        initial={false}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(95, 48, 139, 0.65) 0%, rgba(43, 22, 73, 0.3) 50%, transparent 74%)',
          }}
        />
      </motion.div>

      {/* Camada 3 — reflexo dourado champanhe discreto (velocidade intermediária) */}
      <motion.div
        style={{ y: goldOrbY }}
        className="absolute right-[-12%] bottom-[12%] h-64 w-64 rounded-full opacity-30 blur-3xl will-change-transform"
        initial={false}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(231, 199, 125, 0.45) 0%, rgba(95, 48, 139, 0.15) 50%, transparent 72%)',
          }}
        />
      </motion.div>
    </div>
  )
}
