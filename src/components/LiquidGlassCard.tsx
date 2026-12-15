import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'

interface LiquidGlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  variant?: 'default' | 'elevated' | 'subtle'
  interactive?: boolean
  tilt?: boolean
  gleam?: boolean
  as?: 'div' | 'article' | 'section'
}

function isMotionDisabled(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-motion') === 'off'
  )
}

export default function LiquidGlassCard({
  children,
  variant = 'default',
  interactive = true,
  tilt = true,
  gleam,
  as = 'div',
  className = '',
  ...rest
}: LiquidGlassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const motionOffRef = useRef(false)
  const [hovered, setHovered] = useState(false)

  const rawRotateX = useMotionValue(0)
  const rawRotateY = useMotionValue(0)
  const rotateX = useSpring(rawRotateX, { stiffness: 220, damping: 26, mass: 0.7 })
  const rotateY = useSpring(rawRotateY, { stiffness: 220, damping: 26, mass: 0.7 })

  useEffect(() => {
    const syncMotion = () => {
      const off = isMotionDisabled()
      motionOffRef.current = off
      if (off) {
        setHovered(false)
        rawRotateX.set(0)
        rawRotateY.set(0)
      }
    }
    syncMotion()
    const observer = new MutationObserver(syncMotion)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    return () => {
      observer.disconnect()
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [rawRotateX, rawRotateY])

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!interactive || motionOffRef.current || isMotionDisabled() || !cardRef.current) return
      if (event.pointerType !== 'mouse') return
      const clientX = event.clientX
      const clientY = event.clientY
      if (rafRef.current !== null) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        const el = cardRef.current
        if (!el) return
        const rect = el.getBoundingClientRect()
        const localX = clientX - rect.left
        const localY = clientY - rect.top
        el.style.setProperty('--mouse-x', `${localX}px`)
        el.style.setProperty('--mouse-y', `${localY}px`)
        if (tilt && rect.width > 0 && rect.height > 0) {
          const nx = (localX / rect.width - 0.5) * 2
          const ny = (localY / rect.height - 0.5) * 2
          rawRotateY.set(Math.max(-2.2, Math.min(2.2, nx * 2.2)))
          rawRotateX.set(Math.max(-2.2, Math.min(2.2, -ny * 2.2)))
        }
      })
    },
    [interactive, tilt, rawRotateX, rawRotateY],
  )

  const handlePointerLeave = useCallback(() => {
    if (!interactive) return
    setHovered(false)
    rawRotateX.set(0)
    rawRotateY.set(0)
  }, [interactive, rawRotateX, rawRotateY])

  const surfaceClass =
    variant === 'elevated'
      ? 'liquid-glass-elevated'
      : variant === 'subtle'
        ? 'liquid-glass-recessed'
        : 'liquid-glass'

  const showGleam = gleam ?? variant !== 'subtle'
  const MotionTag = as === 'article' ? motion.article : as === 'section' ? motion.section : motion.div

  return (
    <MotionTag
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={(event) =>
        interactive &&
        !motionOffRef.current &&
        !isMotionDisabled() &&
        event.pointerType === 'mouse' &&
        setHovered(true)
      }
      onPointerLeave={handlePointerLeave}
      style={
        interactive && tilt
          ? {
              rotateX,
              rotateY,
              transformPerspective: 1100,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      className={`relative overflow-hidden ${surfaceClass} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {/* Calm Optical Surface Refraction & Razor-Thin 1px Top Specular Edge */}
      {showGleam && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] opacity-70"
            style={{ background: 'var(--glass-surface-sheen)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 z-[1] h-px"
            style={{ background: 'var(--glass-top-gleam)' }}
          />
        </>
      )}

      {/* Cursor-Tracked Optical Refraction & 1px Specular Edge Rim */}
      {interactive && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
            style={{
              opacity: hovered ? 1 : 0,
              background:
                'radial-gradient(280px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), var(--spotlight-surface), transparent 64%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] p-px transition-opacity duration-300"
            style={{
              opacity: hovered ? 1 : 0,
              background:
                'radial-gradient(220px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), var(--spotlight-rim), rgba(125, 211, 252, 0.28) 46%, transparent 76%)',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        </>
      )}

      <div className="relative z-[2] h-full">{children}</div>
    </MotionTag>
  )
}
