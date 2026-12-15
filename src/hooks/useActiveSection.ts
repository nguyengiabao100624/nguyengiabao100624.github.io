import { useEffect, useState } from 'react'

/**
 * Zero-Reflow rAF-Throttled Active Section Tracker.
 * Caches section vertical offsets via rAF-coalesced ResizeObserver so touch-scrolling on mobile
 * and wheel-scrolling on desktop ONLY compare `window.scrollY` against cached numbers —
 * zero `getBoundingClientRect()` or `scrollHeight` synchronous layout reads during scroll.
 */
export function useActiveSection(sectionIds: readonly string[]) {
  const [activeId, setActiveId] = useState<string>(sectionIds[0] ?? 'profile')

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    let sectionOffsets: { id: string; top: number }[] = []
    let maxScroll = 0
    let viewportH = window.innerHeight
    let scrollRafId: number | null = null
    let measureRafId: number | null = null

    const measureOffsets = () => {
      const sy = window.scrollY
      viewportH = window.innerHeight
      sectionOffsets = elements.map((el) => ({
        id: el.id,
        top: el.getBoundingClientRect().top + sy,
      }))
      maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportH)
    }

    const evaluateActive = () => {
      scrollRafId = null
      if (sectionOffsets.length === 0) return
      const sy = window.scrollY

      const last = sectionOffsets[sectionOffsets.length - 1]
      if (maxScroll > 0 && maxScroll - sy < 8 && last.top - sy < viewportH) {
        setActiveId((prev) => (prev === last.id ? prev : last.id))
        return
      }

      const probe = sy + Math.min(viewportH * 0.24, 180)
      let matched = sectionOffsets[0].id
      for (let i = sectionOffsets.length - 1; i >= 0; i -= 1) {
        if (sectionOffsets[i].top <= probe) {
          matched = sectionOffsets[i].id
          break
        }
      }
      setActiveId((prev) => (prev === matched ? prev : matched))
    }

    const onScroll = () => {
      if (scrollRafId === null) {
        scrollRafId = window.requestAnimationFrame(evaluateActive)
      }
    }

    const scheduleMeasure = () => {
      if (measureRafId !== null) return
      measureRafId = window.requestAnimationFrame(() => {
        measureRafId = null
        measureOffsets()
        evaluateActive()
      })
    }

    measureOffsets()
    evaluateActive()

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleMeasure)
      ro.observe(document.documentElement)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', scheduleMeasure, { passive: true })
    return () => {
      ro?.disconnect()
      if (scrollRafId !== null) window.cancelAnimationFrame(scrollRafId)
      if (measureRafId !== null) window.cancelAnimationFrame(measureRafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [sectionIds])

  return activeId
}
