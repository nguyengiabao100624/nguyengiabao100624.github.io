import { useEffect } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

/**
 * Living Sculpted Liquid-Glass Silk & Caustic Light Backdrop
 * Responds fluidly to both scroll parallax AND subtle mouse movement,
 * projecting bright sapphire/crystal-silver sculpted light crests directly behind
 * the transparent glass panels so refraction is unmistakably clear and alive.
 */
export default function StudioLightBackdrop() {
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothX = useSpring(pointerX, { stiffness: 45, damping: 24, mass: 1.2 })
  const smoothY = useSpring(pointerY, { stiffness: 45, damping: 24, mass: 1.2 })

  useEffect(() => {
    if (reduced) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const nx = (e.clientX / window.innerWidth - 0.5) * 46
      const ny = (e.clientY / window.innerHeight - 0.5) * 34
      pointerX.set(nx)
      pointerY.set(ny)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [pointerX, pointerY, reduced])

  const parallaxA = useTransform(scrollYProgress, [0, 1], [0, -170])
  const parallaxB = useTransform(scrollYProgress, [0, 1], [0, 150])
  const rotateRibbon = useTransform(scrollYProgress, [0, 1], [-2.5, 4.5])
  const inverseX = useTransform(smoothX, (v) => -v * 0.85)
  const inverseY = useTransform(smoothY, (v) => -v * 0.85)

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Living Ambient Caustic Orbs */}
      <motion.div
        style={reduced ? undefined : { x: smoothX, y: parallaxA }}
        className="animate-ribbon-a absolute -top-[14%] -right-[8%] h-[64vh] w-[68vw] rounded-full opacity-95 blur-[84px] dark:opacity-100"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(56, 189, 248, 0.42) 0%, rgba(37, 99, 235, 0.26) 44%, transparent 72%)',
          }}
        />
      </motion.div>

      <motion.div
        style={reduced ? undefined : { x: inverseX, y: parallaxB }}
        className="animate-ribbon-b absolute top-[28%] -left-[12%] h-[60vh] w-[64vw] rounded-full opacity-90 blur-[88px] dark:opacity-100"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(125, 211, 252, 0.36) 0%, rgba(29, 78, 216, 0.24) 48%, transparent 74%)',
          }}
        />
      </motion.div>

      <motion.div
        style={reduced ? undefined : { x: smoothX, y: inverseY }}
        className="animate-ribbon-a absolute -bottom-[14%] right-[4%] h-[60vh] w-[64vw] rounded-full opacity-95 blur-[88px] dark:opacity-100"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(186, 230, 253, 0.34) 0%, rgba(30, 64, 175, 0.24) 48%, transparent 74%)',
          }}
        />
      </motion.div>

      {/* Sculpted Glossy Optical Ribbons — Dark Mode */}
      <motion.svg
        style={reduced ? undefined : { x: smoothX, y: parallaxA, rotate: rotateRibbon }}
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="hidden h-[120%] w-[108%] -translate-x-[4%] opacity-100 dark:block"
      >
        <defs>
          <linearGradient id="dark-ribbon-1" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.12" />
            <stop offset="28%" stopColor="#2563eb" stopOpacity="0.54" />
            <stop offset="56%" stopColor="#bae6fd" stopOpacity="0.58" />
            <stop offset="78%" stopColor="#38bdf8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#030712" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-ribbon-2" x1="100%" y1="10%" x2="0%" y2="95%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.12" />
            <stop offset="38%" stopColor="#e0f2fe" stopOpacity="0.44" />
            <stop offset="68%" stopColor="#1d4ed8" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#030712" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-ribbon-3" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0" />
            <stop offset="45%" stopColor="#e0f2fe" stopOpacity="0.32" />
            <stop offset="75%" stopColor="#3b82f6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#030712" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-spec-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="68%" stopColor="#7dd3fc" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="dark-silk-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="dark-edge-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="1.8" />
          </filter>
        </defs>

        <g className="animate-ribbon-a">
          <path
            d="M-140 760 C 260 635, 560 280, 960 335 C 1280 380, 1460 200, 1760 60 L 1760 275 C 1420 430, 1220 550, 880 492 C 520 440, 240 785, -140 905 Z"
            fill="url(#dark-ribbon-1)"
            filter="url(#dark-silk-blur)"
          />
          <path
            d="M-120 770 C 270 644, 570 296, 960 348 C 1270 390, 1455 222, 1740 86"
            fill="none"
            stroke="url(#dark-spec-edge)"
            strokeWidth="3.2"
            filter="url(#dark-edge-blur)"
          />
        </g>

        <g className="animate-ribbon-b">
          <path
            d="M-160 220 C 190 390, 520 675, 940 632 C 1260 600, 1460 455, 1760 530 L 1760 725 C 1430 650, 1210 785, 860 800 C 460 818, 170 535, -160 375 Z"
            fill="url(#dark-ribbon-2)"
            filter="url(#dark-silk-blur)"
          />
          <path
            d="M-140 236 C 200 402, 530 688, 940 645 C 1255 612, 1455 472, 1740 546"
            fill="none"
            stroke="url(#dark-spec-edge)"
            strokeWidth="2.8"
            opacity="0.9"
            filter="url(#dark-edge-blur)"
          />
        </g>

        <g className="animate-ribbon-a">
          <path
            d="M-100 470 C 320 260, 740 240, 1180 450 C 1420 560, 1580 440, 1740 340 L 1740 430 C 1540 540, 1380 650, 1120 530 C 710 340, 320 355, -100 565 Z"
            fill="url(#dark-ribbon-3)"
            filter="url(#dark-silk-blur)"
          />
        </g>
      </motion.svg>

      {/* Sculpted Crystal Dew Ribbons — Light Mode */}
      <motion.svg
        style={reduced ? undefined : { x: smoothX, y: parallaxA, rotate: rotateRibbon }}
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="block h-[120%] w-[108%] -translate-x-[4%] opacity-100 dark:hidden"
      >
        <defs>
          <linearGradient id="light-ribbon-1" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.28" />
            <stop offset="32%" stopColor="#60a5fa" stopOpacity="0.54" />
            <stop offset="56%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="80%" stopColor="#94a3b8" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#e5eef9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-ribbon-2" x1="100%" y1="10%" x2="0%" y2="95%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.34" />
            <stop offset="42%" stopColor="#ffffff" stopOpacity="0.94" />
            <stop offset="70%" stopColor="#60a5fa" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#e5eef9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-spec-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
            <stop offset="44%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="72%" stopColor="#2563eb" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="light-silk-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="light-edge-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="1.8" />
          </filter>
        </defs>

        <g className="animate-ribbon-a">
          <path
            d="M-140 760 C 260 635, 560 280, 960 335 C 1280 380, 1460 200, 1760 60 L 1760 275 C 1420 430, 1220 550, 880 492 C 520 440, 240 785, -140 905 Z"
            fill="url(#light-ribbon-1)"
            filter="url(#light-silk-blur)"
          />
          <path
            d="M-120 770 C 270 644, 570 296, 960 348 C 1270 390, 1455 222, 1740 86"
            fill="none"
            stroke="url(#light-spec-edge)"
            strokeWidth="4"
            filter="url(#light-edge-blur)"
          />
        </g>

        <g className="animate-ribbon-b">
          <path
            d="M-160 220 C 190 390, 520 675, 940 632 C 1260 600, 1460 455, 1760 530 L 1760 725 C 1430 650, 1210 785, 860 800 C 460 818, 170 535, -160 375 Z"
            fill="url(#light-ribbon-2)"
            filter="url(#light-silk-blur)"
          />
          <path
            d="M-140 236 C 200 402, 530 688, 940 645 C 1255 612, 1455 472, 1740 546"
            fill="none"
            stroke="url(#light-spec-edge)"
            strokeWidth="3.4"
            opacity="0.95"
            filter="url(#light-edge-blur)"
          />
        </g>
      </motion.svg>
    </div>
  )
}
