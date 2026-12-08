import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

/**
 * Camadas de luz ambiente Royal Liquid Glass com Parallax (Motion useScroll + useTransform).
 * Cada camada se move em velocidade diferente durante a rolagem, criando profundidade real em 60fps.
 */
export default function AmbientParallax() {
  const prefersReduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 110, damping: 24, mass: 0.45 })

  // Usa scrollYProgress (0..1) para manter o parallax proporcional em telas curtas ou muito longas sem sair dos limites
  const topOrbY = useTransform(smoothProgress, [0, 1], [0, -90])
  const midOrbY = useTransform(smoothProgress, [0, 1], [0, 85])
  const goldOrbY = useTransform(smoothProgress, [0, 1], [0, -65])

  if (prefersReduced) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed -inset-x-[10vw] -inset-y-[12vh] z-0 overflow-hidden"
    >
      {/* Camada 1 — luz ambiente superior direita (move mais rápido para cima) */}
      <motion.div
        style={{ y: topOrbY }}
        className="absolute top-[4%] right-[-4%] h-80 w-80 rounded-full opacity-55 blur-3xl will-change-transform"
        initial={false}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--color-ambient-purple) 78%, transparent) 0%, color-mix(in srgb, var(--color-ambient-purple) 30%, transparent) 45%, transparent 72%)',
          }}
        />
      </motion.div>

      {/* Camada 2 — profundidade intermediária à esquerda (move para baixo criando paralaxe cruzada) */}
      <motion.div
        style={{ y: midOrbY }}
        className="absolute top-[38%] left-[-6%] h-96 w-96 rounded-full opacity-50 blur-3xl will-change-transform"
        initial={false}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--color-ambient-purple) 65%, transparent) 0%, color-mix(in srgb, var(--color-surface) 35%, transparent) 50%, transparent 74%)',
          }}
        />
      </motion.div>

      {/* Camada 3 — reflexo dourado champanhe discreto (velocidade intermediária) */}
      <motion.div
        style={{ y: goldOrbY }}
        className="absolute right-[0%] bottom-[16%] h-64 w-64 rounded-full opacity-30 blur-3xl will-change-transform"
        initial={false}
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--color-primary) 45%, transparent) 0%, color-mix(in srgb, var(--color-ambient-purple) 18%, transparent) 50%, transparent 72%)',
          }}
        />
      </motion.div>
    </div>
  )
}
