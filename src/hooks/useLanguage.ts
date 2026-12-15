import { startTransition, useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from '@/data/portfolioData'

const STORAGE_KEY = 'ngb-portfolio-lang'

function getInitialLang(): Lang {
  if (typeof window === 'undefined') return 'vi'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'vi' || saved === 'en') return saved
  } catch {
    // ignore storage errors
  }
  return 'vi'
}

function isMotionDisabled(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-motion') === 'off'
  )
}

/**
 * Smooth Two-Phase Language Switcher:
 * - `pillLang` updates on Frame 0 so the `VI | EN` water droplet glides immediately at 60fps
 *   without waiting for full-page text reconciliation.
 * - `isTransitioning` drives a lightweight GPU-composited (`opacity + translate3d`) crossfade
 *   around the actual `lang` swap inside React `startTransition`.
 * - Ref-synchronized timers prevent rapid-click stale-closure glitches when toggling `VI <-> EN`.
 */
export function useLanguage() {
  const [lang, setLangState] = useState<Lang>(getInitialLang)
  const [pillLang, setPillLang] = useState<Lang>(() => lang)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const langRef = useRef<Lang>(lang)
  const pillLangRef = useRef<Lang>(pillLang)
  const swapTimerRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)

  useEffect(() => {
    langRef.current = lang
    document.documentElement.lang = lang
    document.title =
      lang === 'vi'
        ? 'Nguyễn Gia Bảo — Portfolio Hệ thống Nhúng, Firmware & AIoT'
        : 'Nguyen Gia Bao — Embedded Systems, Firmware & AIoT Portfolio'
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignore storage errors
    }
  }, [lang])

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current)
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
    }
  }, [])

  const setLang = useCallback((next: Lang) => {
    if (
      next === pillLangRef.current &&
      next === langRef.current &&
      swapTimerRef.current === null
    ) {
      return
    }

    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current)
      swapTimerRef.current = null
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }

    // Frame 0: let the VI | EN water droplet start sliding immediately at 60fps
    pillLangRef.current = next
    setPillLang(next)

    if (isMotionDisabled()) {
      langRef.current = next
      setIsTransitioning(false)
      setLangState(next)
      return
    }

    setIsTransitioning(true)
    swapTimerRef.current = window.setTimeout(() => {
      swapTimerRef.current = null
      langRef.current = next
      startTransition(() => {
        setLangState(next)
      })
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null
        setIsTransitioning(false)
      }, 24)
    }, 72)
  }, [])

  return { lang, pillLang, isTransitioning, setLang }
}
