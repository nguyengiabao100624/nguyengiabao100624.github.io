import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

export type ThemeToggleOrigin =
  | {
      clientX?: number
      clientY?: number
      currentTarget?: EventTarget | null
    }
  | MouseEvent
  | ReactMouseEvent<HTMLElement>
  | undefined

interface ViewTransitionHandle {
  ready: Promise<void>
  finished: Promise<void>
  updateCallbackDone?: Promise<void>
  skipTransition: () => void
}

type DocumentWithVT = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionHandle
}

const STORAGE_KEY = 'ngb-liquid-glass-theme'
const WAVE_DURATION_MS = 440
const WAVE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

export function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore storage errors
  }
  return 'dark'
}

function persistTheme(theme: Theme) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // ignore storage errors
  }
}

function isMotionDisabled(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-motion') === 'off'
  )
}

export function applyThemeClass(theme: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme

  const themeColor = theme === 'dark' ? '#040812' : '#e2ecf9'
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta && document.head) {
    meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)
  }
  if (meta) {
    meta.setAttribute('content', themeColor)
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ngb-theme-sync', { detail: theme }))
  }
}

function resolveEpicenter(origin?: unknown): { cx: number; cy: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440

  if (origin && typeof origin === 'object' && 'currentTarget' in origin) {
    const target = (origin as { currentTarget?: unknown }).currentTarget
    if (target instanceof Element) {
      const rect = target.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        return {
          cx: Math.round((rect.left + rect.width / 2) * 100) / 100,
          cy: Math.round((rect.top + rect.height / 2) * 100) / 100,
        }
      }
    }
  }

  if (typeof document !== 'undefined') {
    const toggleBtn = document.querySelector('[data-testid="theme-toggle"]')
    if (toggleBtn) {
      const rect = toggleBtn.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        return {
          cx: Math.round((rect.left + rect.width / 2) * 100) / 100,
          cy: Math.round((rect.top + rect.height / 2) * 100) / 100,
        }
      }
    }
  }

  if (origin && typeof origin === 'object') {
    const { clientX, clientY } = origin as { clientX?: unknown; clientY?: unknown }
    if (
      typeof clientX === 'number' &&
      typeof clientY === 'number' &&
      Number.isFinite(clientX) &&
      Number.isFinite(clientY) &&
      (clientX > 0 || clientY > 0)
    ) {
      return {
        cx: Math.round(clientX * 100) / 100,
        cy: Math.round(clientY * 100) / 100,
      }
    }
  }

  return { cx: Math.max(24, vw - 80), cy: 36 }
}

function resetWaveElement(waveEl: HTMLElement | null) {
  if (!waveEl) return
  waveEl.style.opacity = '0'
  waveEl.style.viewTransitionName = 'none'
  waveEl.style.transform = 'none'
  waveEl.removeAttribute('data-wave-to')
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const themeRef = useRef<Theme>(theme)
  const activeVtRef = useRef<ViewTransitionHandle | null>(null)
  const activeAnimsRef = useRef<Animation[]>([])
  const transitionSeqRef = useRef(0)
  const cleanupTimerRef = useRef<number | null>(null)

  useEffect(() => {
    themeRef.current = theme
    applyThemeClass(theme)
    persistTheme(theme)
  }, [theme])

  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current)
      }
      for (const anim of activeAnimsRef.current) {
        try {
          anim.cancel()
        } catch {
          // ignore cancelled animation
        }
      }
      activeAnimsRef.current = []
      if (activeVtRef.current) {
        try {
          activeVtRef.current.skipTransition()
        } catch {
          // ignore skipped transition
        }
        activeVtRef.current = null
      }
      if (typeof document !== 'undefined') {
        document.documentElement.removeAttribute('data-theme-transitioning')
        resetWaveElement(document.getElementById('liquid-theme-wave'))
      }
    }
  }, [])

  const toggleTheme = useCallback((origin?: unknown) => {
    const nextTheme: Theme = themeRef.current === 'dark' ? 'light' : 'dark'
    themeRef.current = nextTheme

    if (typeof window === 'undefined' || typeof document === 'undefined') {
      setTheme(nextTheme)
      return
    }

    const seq = ++transitionSeqRef.current
    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current)
      cleanupTimerRef.current = null
    }

    for (const anim of activeAnimsRef.current) {
      try {
        anim.cancel()
      } catch {
        // ignore cancelled animation
      }
    }
    activeAnimsRef.current = []

    if (activeVtRef.current) {
      const prevVt = activeVtRef.current
      activeVtRef.current = null
      try {
        prevVt.skipTransition()
      } catch {
        // ignore skip error on completed transition
      }
    }

    const root = document.documentElement
    const waveEl = document.getElementById('liquid-theme-wave')

    if (isMotionDisabled()) {
      root.removeAttribute('data-theme-transitioning')
      resetWaveElement(waveEl)
      setTheme(nextTheme)
      applyThemeClass(nextTheme)
      persistTheme(nextTheme)
      return
    }

    const { cx, cy } = resolveEpicenter(origin)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const endRadius =
      Math.round(Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) * 100) / 100

    const doc = document as DocumentWithVT
    if (typeof doc.startViewTransition !== 'function') {
      root.removeAttribute('data-theme-transitioning')
      setTheme(nextTheme)
      applyThemeClass(nextTheme)
      persistTheme(nextTheme)

      if (waveEl && typeof waveEl.animate === 'function') {
        const diameter = Math.ceil(endRadius * 2)
        waveEl.setAttribute('data-wave-to', nextTheme)
        waveEl.style.viewTransitionName = 'none'
        waveEl.style.left = `${cx - diameter / 2}px`
        waveEl.style.top = `${cy - diameter / 2}px`
        waveEl.style.width = `${diameter}px`
        waveEl.style.height = `${diameter}px`
        waveEl.style.opacity = '1'
        const fallbackAnim = waveEl.animate(
          [
            { transform: 'scale(0.015)', opacity: 0.9 },
            { transform: 'scale(1.01)', opacity: 0 },
          ],
          { duration: 420, easing: WAVE_EASING },
        )
        activeAnimsRef.current.push(fallbackAnim)
        fallbackAnim.finished
          .catch(() => {})
          .finally(() => {
            try {
              fallbackAnim.cancel()
            } catch {
              // ignore cancelled animation
            }
            if (transitionSeqRef.current === seq) {
              activeAnimsRef.current = []
              resetWaveElement(waveEl)
            }
          })
      }
      return
    }

    // Place compact unclipped in-viewport optical meniscus circle before snapshot capture
    const boxSize = Math.max(160, Math.min(640, vw - 16, vh - 16))
    const boxRadius = boxSize / 2
    const boxLeft = Math.round(vw / 2 - boxRadius)
    const boxTop = Math.round(vh / 2 - boxRadius)
    const dx = Math.round((cx - (boxLeft + boxRadius)) * 100) / 100
    const dy = Math.round((cy - (boxTop + boxRadius)) * 100) / 100
    const endScale = (endRadius * 1.003) / boxRadius

    if (waveEl) {
      waveEl.setAttribute('data-wave-to', nextTheme)
      waveEl.style.left = `${boxLeft}px`
      waveEl.style.top = `${boxTop}px`
      waveEl.style.width = `${boxSize}px`
      waveEl.style.height = `${boxSize}px`
      waveEl.style.transform = 'none'
      waveEl.style.opacity = '1'
      waveEl.style.viewTransitionName = 'liquid-theme-wave'
    }

    root.setAttribute('data-theme-transitioning', 'true')

    const finalizeIfLatest = () => {
      if (transitionSeqRef.current !== seq) return
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current)
        cleanupTimerRef.current = null
      }
      activeVtRef.current = null
      for (const anim of activeAnimsRef.current) {
        try {
          anim.cancel()
        } catch {
          // ignore cancelled animation
        }
      }
      activeAnimsRef.current = []
      root.removeAttribute('data-theme-transitioning')
      resetWaveElement(waveEl)
    }

    cleanupTimerRef.current = window.setTimeout(finalizeIfLatest, WAVE_DURATION_MS + 140)

    let vt: ViewTransitionHandle
    try {
      vt = doc.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme)
        })
        applyThemeClass(nextTheme)
        persistTheme(nextTheme)
      })
    } catch {
      setTheme(nextTheme)
      applyThemeClass(nextTheme)
      persistTheme(nextTheme)
      finalizeIfLatest()
      return
    }

    activeVtRef.current = vt
    vt.updateCallbackDone?.catch(() => {})

    vt.ready
      .then(() => {
        if (transitionSeqRef.current !== seq) return

        const rootAnim = root.animate(
          {
            clipPath: [
              `circle(0px at ${cx}px ${cy}px)`,
              `circle(${endRadius}px at ${cx}px ${cy}px)`,
            ],
          },
          {
            duration: WAVE_DURATION_MS,
            easing: WAVE_EASING,
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        activeAnimsRef.current.push(rootAnim)

        if (waveEl) {
          const waveAnim = root.animate(
            [
              {
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(0)`,
                opacity: 0.94,
                offset: 0,
              },
              {
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${endScale * 0.68})`,
                opacity: 0.84,
                offset: 0.68,
              },
              {
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${endScale})`,
                opacity: 0,
                offset: 1,
              },
            ],
            {
              duration: WAVE_DURATION_MS,
              easing: WAVE_EASING,
              fill: 'forwards',
              pseudoElement: '::view-transition-new(liquid-theme-wave)',
            },
          )
          activeAnimsRef.current.push(waveAnim)
        }
      })
      .catch(() => {
        // transition skipped by rapid click; handled cleanly without unhandled rejection
      })

    vt.finished.catch(() => {}).finally(finalizeIfLatest)
  }, [])

  return { theme, toggleTheme }
}
