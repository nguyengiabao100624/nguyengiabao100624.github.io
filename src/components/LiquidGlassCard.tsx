import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'

interface LiquidGlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  variant?: 'default' | 'elevated' | 'subtle'
  interactive?: boolean
  as?: 'div' | 'article' | 'section'
}

export default function LiquidGlassCard({
  children,
  variant = 'default',
  interactive = true,
  as: Tag = 'div',
  className = '',
  ...rest
}: LiquidGlassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const reducedMotionRef = useRef(false)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    reducedMotionRef.current =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!interactive || reducedMotionRef.current || !cardRef.current) return
      if (event.pointerType !== 'mouse') return
      const clientX = event.clientX
      const clientY = event.clientY
      if (rafRef.current !== null) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        const el = cardRef.current
        if (!el) return
        const rect = el.getBoundingClientRect()
        el.style.setProperty('--mouse-x', `${clientX - rect.left}px`)
        el.style.setProperty('--mouse-y', `${clientY - rect.top}px`)
      })
    },
    [interactive],
  )

  const surfaceClass =
    variant === 'elevated'
      ? 'precision-card-elevated'
      : variant === 'subtle'
        ? 'precision-card-subtle'
        : 'precision-card'

  return (
    <Tag
      ref={cardRef as RefObject<HTMLDivElement>}
      onPointerMove={handlePointerMove}
      onPointerEnter={(event) =>
        interactive &&
        !reducedMotionRef.current &&
        event.pointerType === 'mouse' &&
        setHovered(true)
      }
      onPointerLeave={() => interactive && setHovered(false)}
      className={`relative overflow-hidden ${surfaceClass} ${className}`}
      {...rest}
    >
      {interactive && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
            style={{
              opacity: hovered ? 1 : 0,
              background:
                'radial-gradient(380px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), var(--spotlight-surface), transparent 68%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] p-[1px] transition-opacity duration-300"
            style={{
              opacity: hovered ? 1 : 0,
              background:
                'radial-gradient(260px circle at var(--mouse-x, 50%) var(--mouse-y, 0%), var(--spotlight-rim), transparent 72%)',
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
