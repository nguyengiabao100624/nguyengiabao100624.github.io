import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react'

const STIFFNESS = 260
const DAMPING = 23

interface DropletBox {
  x: number
  y: number
  w: number
  h: number
}

interface SpringState extends DropletBox {
  vx: number
  vy: number
  vw: number
  vh: number
}

export function isMotionDisabled(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-motion') === 'off'
  )
}

export interface LiquidDropletTrackProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string
  activeId: string
  watchKey?: string
  as?: 'div' | 'nav'
  thumbClassName?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * Measured Apple iOS 26 / visionOS Viscous Water-Droplet Sliding Track.
 * Renders a single persistent physical droplet thumb (`data-droplet-thumb={id}`)
 * that never unmounts and glides smoothly across tabs via a 60fps damped spring
 * physics solver with velocity-driven surface-tension stretch.
 */
export function LiquidDropletTrack({
  id,
  activeId,
  watchKey,
  as = 'div',
  className = '',
  thumbClassName = '',
  children,
  ...rest
}: LiquidDropletTrackProps) {
  const containerRef = useRef<HTMLElement | null>(null)
  const thumbRef = useRef<HTMLDivElement | null>(null)
  const sheenRef = useRef<HTMLSpanElement | null>(null)

  const initializedRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)

  const targetRef = useRef<DropletBox>({ x: 0, y: 0, w: 0, h: 0 })
  const stateRef = useRef<SpringState>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    vx: 0,
    vy: 0,
    vw: 0,
    vh: 0,
  })

  const applyThumbDom = useCallback((s: SpringState, gliding: boolean) => {
    const thumb = thumbRef.current
    if (!thumb) return

    if (s.w <= 0 || s.h <= 0) {
      thumb.style.opacity = '0'
      return
    }

    const absVx = Math.abs(s.vx)
    const stretch = gliding && absVx > 12 ? Math.min(0.15, absVx * 0.00014) : 0
    const scaleX = 1 + stretch
    const scaleY = 1 - stretch * 0.36

    thumb.style.opacity = '1'
    thumb.style.width = `${s.w.toFixed(2)}px`
    thumb.style.height = `${s.h.toFixed(2)}px`
    thumb.style.transformOrigin = 'center center'
    thumb.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`

    const sheen = sheenRef.current
    if (sheen) {
      if (gliding && absVx > 12) {
        const sheenOpacity = Math.min(0.42, absVx * 0.00038)
        const shiftPct = s.vx >= 0 ? 16 : -16
        sheen.style.opacity = sheenOpacity.toFixed(3)
        sheen.style.transform = `translate3d(${shiftPct}%, 0, 0)`
      } else {
        sheen.style.opacity = '0'
        sheen.style.transform = 'translate3d(0%, 0, 0)'
      }
    }
  }, [])

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const tickRef = useRef<(now: number) => void>(() => {})

  useLayoutEffect(() => {
    tickRef.current = (now: number) => {
      const target = targetRef.current
      const s = stateRef.current

      if (isMotionDisabled()) {
        s.x = target.x
        s.y = target.y
        s.w = target.w
        s.h = target.h
        s.vx = 0
        s.vy = 0
        s.vw = 0
        s.vh = 0
        applyThumbDom(s, false)
        rafRef.current = null
        return
      }

      const rawDt = (now - lastTimeRef.current) / 1000
      lastTimeRef.current = now
      const dt = Math.min(Math.max(rawDt, 0.001), 0.032)

      // Sub-step if frame delta exceeds 18ms so spring integration stays exact even under CPU load
      const subSteps = dt > 0.018 ? 2 : 1
      const stepDt = dt / subSteps

      for (let i = 0; i < subSteps; i += 1) {
        const ax = (target.x - s.x) * STIFFNESS - s.vx * DAMPING
        const ay = (target.y - s.y) * STIFFNESS - s.vy * DAMPING
        const aw = (target.w - s.w) * STIFFNESS - s.vw * DAMPING
        const ah = (target.h - s.h) * STIFFNESS - s.vh * DAMPING

        s.vx += ax * stepDt
        s.vy += ay * stepDt
        s.vw += aw * stepDt
        s.vh += ah * stepDt

        s.x += s.vx * stepDt
        s.y += s.vy * stepDt
        s.w += s.vw * stepDt
        s.h += s.vh * stepDt
      }

      const isSettled =
        Math.abs(target.x - s.x) < 0.2 &&
        Math.abs(target.y - s.y) < 0.2 &&
        Math.abs(target.w - s.w) < 0.2 &&
        Math.abs(target.h - s.h) < 0.2 &&
        Math.abs(s.vx) < 1.5 &&
        Math.abs(s.vy) < 1.5 &&
        Math.abs(s.vw) < 1.5 &&
        Math.abs(s.vh) < 1.5

      if (isSettled) {
        s.x = target.x
        s.y = target.y
        s.w = target.w
        s.h = target.h
        s.vx = 0
        s.vy = 0
        s.vw = 0
        s.vh = 0
        applyThumbDom(s, false)
        rafRef.current = null
        return
      }

      applyThumbDom(s, true)
      rafRef.current = window.requestAnimationFrame((nextNow) => tickRef.current(nextNow))
    }
  }, [applyThumbDom])

  const syncTargetFromDom = useCallback(() => {
    const container = containerRef.current
    if (!container) return

    const items = container.querySelectorAll<HTMLElement>('[data-droplet-item]')
    let activeEl: HTMLElement | null = null
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].getAttribute('data-droplet-item') === activeId) {
        activeEl = items[i]
        break
      }
    }

    if (!activeEl) {
      if (!initializedRef.current) {
        applyThumbDom(stateRef.current, false)
      }
      return
    }

    const nextW = activeEl.offsetWidth
    const nextH = activeEl.offsetHeight

    // Defer initialization if container is currently display:none (e.g. desktop nav on mobile viewport)
    if (nextW <= 0 || nextH <= 0) {
      return
    }

    const nextBox: DropletBox = {
      x: activeEl.offsetLeft,
      y: activeEl.offsetTop,
      w: nextW,
      h: nextH,
    }

    targetRef.current = nextBox
    const s = stateRef.current

    if (!initializedRef.current || isMotionDisabled()) {
      stopLoop()
      s.x = nextBox.x
      s.y = nextBox.y
      s.w = nextBox.w
      s.h = nextBox.h
      s.vx = 0
      s.vy = 0
      s.vw = 0
      s.vh = 0
      initializedRef.current = true
      applyThumbDom(s, false)
      return
    }

    const needsMotion =
      Math.abs(nextBox.x - s.x) >= 0.2 ||
      Math.abs(nextBox.y - s.y) >= 0.2 ||
      Math.abs(nextBox.w - s.w) >= 0.2 ||
      Math.abs(nextBox.h - s.h) >= 0.2 ||
      Math.abs(s.vx) >= 1.5 ||
      Math.abs(s.vy) >= 1.5 ||
      Math.abs(s.vw) >= 1.5 ||
      Math.abs(s.vh) >= 1.5

    if (needsMotion && rafRef.current === null) {
      lastTimeRef.current = performance.now()
      rafRef.current = window.requestAnimationFrame((now) => tickRef.current(now))
    } else if (!needsMotion) {
      s.x = nextBox.x
      s.y = nextBox.y
      s.w = nextBox.w
      s.h = nextBox.h
      applyThumbDom(s, false)
    }
  }, [activeId, applyThumbDom, stopLoop])

  useLayoutEffect(() => {
    syncTargetFromDom()
  }, [syncTargetFromDom, watchKey])

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      syncTargetFromDom()
    })

    observer.observe(container)
    const items = container.querySelectorAll<HTMLElement>('[data-droplet-item]')
    items.forEach((el) => observer.observe(el))

    return () => {
      observer.disconnect()
    }
  }, [syncTargetFromDom, watchKey])

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(() => {
      if (isMotionDisabled()) {
        syncTargetFromDom()
      }
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    return () => observer.disconnect()
  }, [syncTargetFromDom])

  useEffect(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      let cancelled = false
      document.fonts.ready.then(() => {
        if (!cancelled) syncTargetFromDom()
      })
      return () => {
        cancelled = true
      }
    }
    return undefined
  }, [syncTargetFromDom])

  useEffect(() => {
    return () => {
      stopLoop()
    }
  }, [stopLoop])

  const setContainerNode = useCallback((node: HTMLElement | null) => {
    containerRef.current = node
  }, [])

  const mergedClassName = `relative isolate ${className}`.trim()

  const dropletThumb = (
    <div
      ref={thumbRef}
      data-droplet-thumb={id}
      aria-hidden="true"
      style={{ transformOrigin: 'center center', opacity: 0 }}
      className={`liquid-droplet-thumb pointer-events-none absolute top-0 left-0 -z-10 overflow-hidden rounded-full will-change-transform ${thumbClassName}`.trim()}
    >
      {/* Whisper-thin 1px Apple iOS 26 top meniscus catchlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2.5 top-[1px] block h-px rounded-full bg-gradient-to-r from-transparent via-white/70 to-transparent"
      />
      {/* Velocity-reactive soft internal specular refraction highlight */}
      <span
        ref={sheenRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          background:
            'radial-gradient(ellipse at 50% 24%, rgba(255,255,255,0.52) 0%, rgba(186,230,253,0.16) 48%, transparent 78%)',
        }}
        className="pointer-events-none absolute inset-0 block rounded-full transition-opacity duration-150"
      />
    </div>
  )

  if (as === 'nav') {
    return (
      <nav ref={setContainerNode} className={mergedClassName} {...rest}>
        {dropletThumb}
        {children}
      </nav>
    )
  }

  return (
    <div ref={setContainerNode} className={mergedClassName} {...rest}>
      {dropletThumb}
      {children}
    </div>
  )
}

export default LiquidDropletTrack
