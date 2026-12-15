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
  /** Increment on user click so even re-clicking or short-hop clicks trigger full water-droplet glow & ripple */
  pulseTick?: number
  watchKey?: string
  as?: 'div' | 'nav'
  thumbClassName?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * Measured Apple iOS 26 / visionOS Viscous Water-Droplet Sliding Track.
 * Renders a single persistent physical droplet thumb (`data-droplet-thumb={id}`)
 * that glides smoothly across tabs via a 60fps damped spring physics solver,
 * stretching with velocity surface-tension AND illuminating with refractive
 * caustic glow when clicked and while gliding.
 */
export function LiquidDropletTrack({
  id,
  activeId,
  pulseTick = 0,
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
  const glowCoreRef = useRef<HTMLSpanElement | null>(null)
  const rippleRingRef = useRef<HTMLSpanElement | null>(null)

  const initializedRef = useRef(false)
  const prevActiveIdRef = useRef<string>(activeId)
  const prevPulseTickRef = useRef<number>(pulseTick)
  const rafRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)

  // Luminous caustic energy (0..1) and surface-tension click swell (0..1)
  const glowRef = useRef<number>(0)
  const rippleRef = useRef<number>(0)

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

  const applyThumbDom = useCallback((s: SpringState, gliding: boolean, glow: number, ripple: number) => {
    const thumb = thumbRef.current
    if (!thumb) return

    if (s.w <= 0 || s.h <= 0) {
      thumb.style.opacity = '0'
      return
    }

    const absVx = Math.abs(s.vx)
    const velocityStretch = gliding && absVx > 12 ? Math.min(0.15, absVx * 0.00014) : 0
    // Subtle liquid surface-tension swell on click impact: rises fast and settles smoothly
    const clickSwell = ripple > 0.01 ? Math.sin(ripple * Math.PI) * 0.055 : 0
    const totalStretch = Math.min(0.17, velocityStretch + clickSwell)
    const scaleX = 1 + totalStretch
    const scaleY = 1 - velocityStretch * 0.36 + clickSwell * 0.28

    const clampedGlow = Math.max(0, Math.min(1, glow))

    thumb.style.opacity = '1'
    thumb.style.width = `${s.w.toFixed(2)}px`
    thumb.style.height = `${s.h.toFixed(2)}px`
    thumb.style.transformOrigin = 'center center'
    thumb.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`
    thumb.style.setProperty('--droplet-glow', clampedGlow.toFixed(3))
    thumb.setAttribute('data-droplet-glowing', clampedGlow > 0.06 ? 'true' : 'false')

    const sheen = sheenRef.current
    if (sheen) {
      if ((gliding && absVx > 12) || clampedGlow > 0.04) {
        const velOpacity = gliding ? Math.min(0.5, absVx * 0.00042) : 0
        const sheenOpacity = Math.min(0.88, Math.max(velOpacity, clampedGlow * 0.78))
        const shiftPct = absVx > 24 ? (s.vx >= 0 ? 16 : -16) : 0
        sheen.style.opacity = sheenOpacity.toFixed(3)
        sheen.style.transform = `translate3d(${shiftPct}%, 0, 0)`
      } else {
        sheen.style.opacity = '0'
        sheen.style.transform = 'translate3d(0%, 0, 0)'
      }
    }

    const glowCore = glowCoreRef.current
    if (glowCore) {
      if (clampedGlow > 0.02) {
        glowCore.style.opacity = clampedGlow.toFixed(3)
        const leadShift = absVx > 20 ? (s.vx >= 0 ? 10 : -10) : 0
        glowCore.style.transform = `translate3d(${leadShift}%, 0, 0) scale(${(1 + clampedGlow * 0.1).toFixed(3)})`
      } else {
        glowCore.style.opacity = '0'
        glowCore.style.transform = 'translate3d(0%, 0, 0) scale(1)'
      }
    }

    const rippleRing = rippleRingRef.current
    if (rippleRing) {
      if (ripple > 0.01) {
        // ripple decays 1 -> 0; progress goes 0 -> 1
        const progress = 1 - Math.max(0, Math.min(1, ripple))
        const ringOpacity = Math.sin((1 - progress) * Math.PI * 0.5) * 0.92
        const ringScaleX = 0.94 + progress * 0.16
        const ringScaleY = 0.9 + progress * 0.22
        rippleRing.style.opacity = ringOpacity.toFixed(3)
        rippleRing.style.transform = `scale(${ringScaleX.toFixed(3)}, ${ringScaleY.toFixed(3)})`
      } else {
        rippleRing.style.opacity = '0'
        rippleRing.style.transform = 'scale(0.95, 0.95)'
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
        glowRef.current = 0
        rippleRef.current = 0
        applyThumbDom(s, false, 0, 0)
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

      // Sustain water-droplet caustic glow during high-speed travel, then decay crisply once landing
      const speed = Math.hypot(s.vx, s.vy)
      const velocityGlow = speed > 24 ? Math.min(0.95, speed / 380) : 0
      glowRef.current = Math.max(velocityGlow, glowRef.current * Math.exp(-5.0 * dt))
      rippleRef.current = Math.max(0, rippleRef.current - dt * 3.4)

      const posSettled =
        Math.abs(target.x - s.x) < 0.2 &&
        Math.abs(target.y - s.y) < 0.2 &&
        Math.abs(target.w - s.w) < 0.2 &&
        Math.abs(target.h - s.h) < 0.2 &&
        Math.abs(s.vx) < 1.5 &&
        Math.abs(s.vy) < 1.5 &&
        Math.abs(s.vw) < 1.5 &&
        Math.abs(s.vh) < 1.5

      const glowSettled = glowRef.current < 0.015 && rippleRef.current < 0.01

      if (posSettled) {
        s.x = target.x
        s.y = target.y
        s.w = target.w
        s.h = target.h
        s.vx = 0
        s.vy = 0
        s.vw = 0
        s.vh = 0
      }

      if (posSettled && glowSettled) {
        glowRef.current = 0
        rippleRef.current = 0
        applyThumbDom(s, false, 0, 0)
        rafRef.current = null
        return
      }

      applyThumbDom(s, !posSettled, glowRef.current, rippleRef.current)
      rafRef.current = window.requestAnimationFrame((nextNow) => tickRef.current(nextNow))
    }
  }, [applyThumbDom])

  const startLoopIfNeeded = useCallback(() => {
    if (rafRef.current === null && !isMotionDisabled()) {
      lastTimeRef.current = performance.now()
      rafRef.current = window.requestAnimationFrame((now) => tickRef.current(now))
    }
  }, [])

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
        applyThumbDom(stateRef.current, false, 0, 0)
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
      glowRef.current = 0
      rippleRef.current = 0
      initializedRef.current = true
      prevActiveIdRef.current = activeId
      prevPulseTickRef.current = pulseTick
      applyThumbDom(s, false, 0, 0)
      return
    }

    // Trigger luminous water-droplet glow whenever active tab changes or user clicks
    const activeChanged = prevActiveIdRef.current !== activeId
    const pulseChanged = prevPulseTickRef.current !== pulseTick
    if (activeChanged || pulseChanged) {
      prevActiveIdRef.current = activeId
      prevPulseTickRef.current = pulseTick
      glowRef.current = 1
      rippleRef.current = 1
      applyThumbDom(s, true, glowRef.current, rippleRef.current)
    }

    const needsMotion =
      Math.abs(nextBox.x - s.x) >= 0.2 ||
      Math.abs(nextBox.y - s.y) >= 0.2 ||
      Math.abs(nextBox.w - s.w) >= 0.2 ||
      Math.abs(nextBox.h - s.h) >= 0.2 ||
      Math.abs(s.vx) >= 1.5 ||
      Math.abs(s.vy) >= 1.5 ||
      Math.abs(s.vw) >= 1.5 ||
      Math.abs(s.vh) >= 1.5 ||
      glowRef.current >= 0.015 ||
      rippleRef.current >= 0.01

    if (needsMotion) {
      startLoopIfNeeded()
    } else {
      s.x = nextBox.x
      s.y = nextBox.y
      s.w = nextBox.w
      s.h = nextBox.h
      applyThumbDom(s, false, 0, 0)
    }
  }, [activeId, pulseTick, applyThumbDom, startLoopIfNeeded, stopLoop])

  const syncTargetRef = useRef<() => void>(() => {})
  syncTargetRef.current = syncTargetFromDom

  useLayoutEffect(() => {
    syncTargetFromDom()
  }, [syncTargetFromDom, watchKey])

  // Register ResizeObserver ONCE per track mount — zero observer churn on clicks or language switches
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      syncTargetRef.current()
    })

    observer.observe(container)
    const items = container.querySelectorAll<HTMLElement>('[data-droplet-item]')
    items.forEach((el) => observer.observe(el))

    return () => {
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(() => {
      if (isMotionDisabled()) {
        syncTargetRef.current()
      }
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      let cancelled = false
      document.fonts.ready.then(() => {
        if (!cancelled) syncTargetRef.current()
      })
      return () => {
        cancelled = true
      }
    }
    return undefined
  }, [])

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
      data-droplet-glowing="false"
      aria-hidden="true"
      style={{ transformOrigin: 'center center', opacity: 0 }}
      className={`liquid-droplet-thumb pointer-events-none absolute top-0 left-0 -z-10 overflow-hidden rounded-full will-change-transform ${thumbClassName}`.trim()}
    >
      {/* Crisp 1px Apple iOS 26 top meniscus catchlight */}
      <span
        aria-hidden="true"
        className="liquid-droplet-meniscus pointer-events-none absolute inset-x-2.5 top-[1px] block h-[1.5px] rounded-full"
      />
      {/* Luminous water-droplet caustic bloom activated on click & glide */}
      <span
        ref={glowCoreRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="liquid-droplet-glow-core pointer-events-none absolute inset-0 block rounded-full"
      />
      {/* Expanding caustic water-ripple ring on click impact */}
      <span
        ref={rippleRingRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="liquid-droplet-ripple pointer-events-none absolute inset-[1px] block rounded-full"
      />
      {/* Velocity-reactive internal specular refraction highlight */}
      <span
        ref={sheenRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="liquid-droplet-sheen pointer-events-none absolute inset-0 block rounded-full"
      />
    </div>
  )

  if (as === 'nav') {
    return (
      <nav
        id={id}
        data-droplet-track={id}
        ref={setContainerNode}
        className={mergedClassName}
        {...rest}
      >
        {dropletThumb}
        {children}
      </nav>
    )
  }

  return (
    <div
      id={id}
      data-droplet-track={id}
      ref={setContainerNode}
      className={mergedClassName}
      {...rest}
    >
      {dropletThumb}
      {children}
    </div>
  )
}

export default LiquidDropletTrack
