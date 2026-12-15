import {
  useCallback,
  useEffect,
  useRef,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react'

interface LiquidGlassCardProps extends HTMLAttributes<HTMLElement> {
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

/**
 * Pure 2D GPU-Composited Apple Optical Liquid Glass Card.
 * Avoids `transform-style: preserve-3d`, `perspective`, and per-card Framer Motion
 * spring subscriptions so 16+ backdrop-filter cards composite at locked 60/120fps.
 * Cursor-tracked optical refraction updates CSS custom properties directly via rAF
 * with zero React re-renders and zero scroll layout reads.
 */
export default function LiquidGlassCard({
  children,
  variant = 'default',
  interactive = true,
  tilt: _tilt,
  gleam,
  as = 'div',
  className = '',
  ...rest
}: LiquidGlassCardProps) {
  void _tilt
  const cardRef = useRef<HTMLElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const rectRef = useRef<DOMRect | null>(null)

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const handlePointerEnter = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!interactive || isMotionDisabled() || event.pointerType !== 'mouse') return
      const el = cardRef.current
      if (!el) return
      rectRef.current = el.getBoundingClientRect()
      el.style.setProperty('--spot-opacity', '1')
    },
    [interactive],
  )

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!interactive || isMotionDisabled() || event.pointerType !== 'mouse') return
      const clientX = event.clientX
      const clientY = event.clientY
      if (rafRef.current !== null) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        const el = cardRef.current
        if (!el) return
        const rect = rectRef.current ?? el.getBoundingClientRect()
        el.style.setProperty('--mouse-x', `${(clientX - rect.left).toFixed(1)}px`)
        el.style.setProperty('--mouse-y', `${(clientY - rect.top).toFixed(1)}px`)
      })
    },
    [interactive],
  )

  const handlePointerLeave = useCallback(() => {
    if (!interactive) return
    rectRef.current = null
    const el = cardRef.current
    if (el) el.style.setProperty('--spot-opacity', '0')
  }, [interactive])

  const surfaceClass =
    variant === 'elevated'
      ? 'liquid-glass-elevated'
      : variant === 'subtle'
        ? 'liquid-glass-recessed'
        : 'liquid-glass'

  const showGleam = gleam ?? variant !== 'subtle'
  const Tag = as

  return (
    <Tag
      ref={cardRef as never}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden ${surfaceClass} ${className}`}
      {...rest}
    >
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

      {interactive && (
        <>
          <div
            aria-hidden="true"
            className="liquid-card-spotlight pointer-events-none absolute inset-0 z-[1] transition-opacity duration-200"
            style={{
              opacity: 'var(--spot-opacity, 0)',
              background:
                'radial-gradient(260px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), var(--spotlight-surface), transparent 64%)',
            }}
          />
          <div
            aria-hidden="true"
            className="liquid-card-spotlight pointer-events-none absolute inset-0 z-10 rounded-[inherit] p-px transition-opacity duration-200"
            style={{
              opacity: 'var(--spot-opacity, 0)',
              background:
                'radial-gradient(210px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), var(--spotlight-rim), rgba(125, 211, 252, 0.26) 46%, transparent 76%)',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        </>
      )}

      <div className="relative z-[2] h-full">{children}</div>
    </Tag>
  )
}
