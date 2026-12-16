import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDownToLine, ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { NAV_SECTIONS, PROFILE, UI_COPY, type Lang, type TechBadge } from '@/data/portfolioData'
import type { Theme } from '@/hooks/useTheme'
import { LiquidDropletTrack, isMotionDisabled } from './LiquidDropletTrack'

export const shell = 'mx-auto w-full max-w-[1320px] px-4 min-[390px]:px-5 sm:px-8 lg:px-10'
export const chapter = 'relative py-[clamp(3.75rem,6.5vw,6.75rem)]'
export const heading =
  'text-balance text-[clamp(1.7rem,3.1vw,2.65rem)] leading-[1.15] font-bold tracking-[-0.03em] text-[var(--ink-primary)]'
export const prose =
  'text-pretty text-[clamp(0.94rem,0.91rem+0.18vw,1.03rem)] leading-[var(--body-leading)] text-[var(--ink-secondary)]'
export const pill =
  'group inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96]'
export const primaryPill = `${pill} btn-crystal`
export const secondaryPill = `${pill} btn-liquid-glass`
export const glassPill = secondaryPill
export const iconButton =
  'btn-liquid-glass grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] sm:size-11'

export const SPRING_TAB = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 23,
  mass: 0.9,
}

let activeScrollRaf: number | null = null
let activeScrollCleanup: (() => void) | null = null

function cancelActiveSmoothScroll() {
  if (activeScrollRaf !== null) {
    window.cancelAnimationFrame(activeScrollRaf)
    activeScrollRaf = null
  }
  if (activeScrollCleanup !== null) {
    activeScrollCleanup()
    activeScrollCleanup = null
  }
}

/**
 * Custom 60fps cubic-out smooth scroll (`1 - Math.pow(1 - t, 3)`) that runs
 * reliably on Windows 11 regardless of OS reduced-motion settings, respecting
 * only explicit `data-motion="off"`.
 */
export function smoothScrollToY(targetY: number, durationMs = 560): void {
  if (typeof window === 'undefined') return
  cancelActiveSmoothScroll()

  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const clampedTargetY = Math.max(0, Math.min(targetY, maxScroll))

  if (isMotionDisabled()) {
    window.scrollTo({ top: clampedTargetY, behavior: 'instant' })
    return
  }

  const startY = window.scrollY
  const delta = clampedTargetY - startY
  if (Math.abs(delta) < 1) {
    window.scrollTo({ top: clampedTargetY, behavior: 'instant' })
    return
  }

  const startTime = performance.now()
  const abortOnManualInput = () => {
    cancelActiveSmoothScroll()
  }

  window.addEventListener('wheel', abortOnManualInput, { passive: true })
  window.addEventListener('touchstart', abortOnManualInput, { passive: true })
  activeScrollCleanup = () => {
    window.removeEventListener('wheel', abortOnManualInput)
    window.removeEventListener('touchstart', abortOnManualInput)
  }

  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - startTime) / durationMs))
    const eased = 1 - Math.pow(1 - t, 3)
    window.scrollTo({ top: startY + delta * eased, behavior: 'instant' })
    if (t < 1) {
      activeScrollRaf = window.requestAnimationFrame(step)
    } else {
      cancelActiveSmoothScroll()
    }
  }

  activeScrollRaf = window.requestAnimationFrame(step)
}

export function smoothScrollToElement(
  sectionId: string,
  offset = 82,
  durationMs = 560,
): boolean {
  if (typeof document === 'undefined') return false
  const target = document.getElementById(sectionId)
  if (!target) return false
  const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset)
  smoothScrollToY(y, durationMs)
  return true
}

export function Beacon({ pulse = false }: { pulse?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex size-2 shrink-0 rounded-full bg-[var(--telemetry-emerald)] shadow-[0_0_10px_var(--telemetry-emerald)]"
    >
      {pulse && <span className="animate-radar absolute inset-0 rounded-full bg-inherit" />}
    </span>
  )
}

export function SectionPill({
  children,
  beacon = false,
  pulse = false,
  className = '',
}: {
  children: ReactNode
  beacon?: boolean
  pulse?: boolean
  className?: string
}) {
  return (
    <span
      className={`btn-liquid-glass inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold tracking-tight text-[var(--ink-secondary)] ${className}`}
    >
      {beacon && <Beacon pulse={pulse} />}
      <span className="truncate">{children}</span>
    </span>
  )
}

export function Orb({ download = false }: { download?: boolean }) {
  const Icon = download ? ArrowDownToLine : ArrowUpRight
  return (
    <Icon
      size={16}
      strokeWidth={1.85}
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-250 ease-[var(--ease-liquid)] ${
        download
          ? 'group-hover:translate-y-0.5 group-hover:scale-105'
          : 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105'
      }`}
    />
  )
}

/**
 * Enlarged 3D Translucent Apple Liquid Glass Profile Silhouette Icon (`32x32px` inside `36x36px` orb).
 * Concentric circular-arc shoulder dome and floating sapphire water-bubble head sit close to the
 * inner glass rim without clipping, with dual specular catchlights and caustic rim refraction.
 */
function LiquidProfileIcon() {
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="size-[32px] shrink-0 overflow-visible drop-shadow-[0_1.5px_3px_rgba(29,78,216,0.28)] transition-transform duration-300 ease-[var(--ease-liquid)] group-hover:scale-[1.04]"
    >
      <defs>
        <radialGradient id="lg-prof-head" cx="42%" cy="35%" r="64%" fx="34%" fy="26%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.99" />
          <stop offset="36%" stopColor="#bae6fd" stopOpacity="0.94" />
          <stop offset="75%" stopColor="#3b82f6" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="1" />
        </radialGradient>
        <radialGradient id="lg-prof-body" cx="46%" cy="40%" r="68%" fx="36%" fy="28%">
          <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.97" />
          <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.92" />
          <stop offset="78%" stopColor="#2563eb" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#1e40af" stopOpacity="1" />
        </radialGradient>
        <linearGradient id="lg-prof-bevel" x1="16%" y1="6%" x2="84%" y2="94%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="48%" stopColor="#7dd3fc" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.58" />
        </linearGradient>
      </defs>

      {/* Enlarged 3D Liquid-Bubble Head Sphere sitting close to upper inner glass rim */}
      <circle
        cx="18"
        cy="10.0"
        r="6.4"
        fill="url(#lg-prof-head)"
        stroke="url(#lg-prof-bevel)"
        strokeWidth="1.05"
      />
      {/* Upper-right curved glossy bubble highlight on head */}
      <path
        d="M 16.3 5.4 A 4.7 4.7 0 0 1 22.2 9.3"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.95"
      />
      {/* Lower caustic rim reflection on head */}
      <path
        d="M 14.7 14.2 A 4.9 4.9 0 0 0 21.1 14.4"
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="0.92"
        strokeLinecap="round"
        opacity="0.78"
      />

      {/* Concentric 3D Liquid-Bubble Shoulder Dome hugging the circular orb's lower inner glass rim */}
      <path
        d="M 5.1 26.8 C 6.4 20.9, 11.3 18.2, 18 18.2 C 24.7 18.2, 29.6 20.9, 30.9 26.8 A 15.6 15.6 0 0 1 5.1 26.8 Z"
        fill="url(#lg-prof-body)"
        stroke="url(#lg-prof-bevel)"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Sweeping glossy bubble catchlight along upper-right shoulder dome */}
      <path
        d="M 16.0 20.0 C 21.9 20.0, 26.5 22.1, 28.4 25.9"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.93"
      />
      {/* Concentric lower water-meniscus caustic reflection along curved base */}
      <path
        d="M 10.2 29.8 A 13.8 13.8 0 0 0 25.8 29.8"
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.74"
      />
    </svg>
  )
}

/**
 * Legacy compatibility export preserved for external consumers;
 * primary segmented tracks and header nav use `LiquidDropletTrack` directly.
 */
export function ActivePill({ id, pulseKey }: { id: string; pulseKey?: string }) {
  const motionOff = isMotionDisabled()
  return (
    <motion.span
      aria-hidden="true"
      layoutId={motionOff ? undefined : id}
      transition={SPRING_TAB}
      className="liquid-droplet-thumb pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-full"
    >
      <motion.span
        key={pulseKey ?? 'static'}
        initial={motionOff ? false : { scaleX: 1.12, scaleY: 0.92, opacity: 0.94 }}
        animate={motionOff ? undefined : { scaleX: 1, scaleY: 1, opacity: 1 }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 block rounded-full"
      >
        <span className="pointer-events-none absolute inset-x-2.5 top-[1px] block h-px rounded-full bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </motion.span>
    </motion.span>
  )
}

export function Segments<T extends string>({
  id,
  label,
  items,
  value,
  onChange,
  compact = false,
}: {
  id: string
  label: string
  items: readonly { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
  compact?: boolean
}) {
  const [pulseTick, setPulseTick] = useState(0)
  const watchKey = items.map((item) => `${item.id}:${item.label}`).join('|')

  const handleSegmentClick = (event: MouseEvent<HTMLButtonElement>, itemId: T) => {
    setPulseTick((n) => n + 1)
    onChange(itemId)

    const btn = event.currentTarget
    const track = btn.parentElement
    if (track && track.scrollWidth > track.clientWidth + 2) {
      const desiredLeft = btn.offsetLeft - (track.clientWidth - btn.offsetWidth) / 2
      const maxLeft = Math.max(0, track.scrollWidth - track.clientWidth)
      const clampedLeft = Math.max(0, Math.min(desiredLeft, maxLeft))
      track.scrollTo({
        left: clampedLeft,
        behavior: isMotionDisabled() ? 'instant' : 'smooth',
      })
    }
  }

  return (
    <LiquidDropletTrack
      id={id}
      activeId={value}
      pulseTick={pulseTick}
      watchKey={watchKey}
      role="group"
      aria-label={label}
      style={{ background: 'var(--segment-bg)' }}
      className={`liquid-segment-track inline-flex min-w-0 flex-nowrap items-center gap-0.5 overflow-x-auto overflow-y-hidden rounded-full border border-[var(--segment-border)] [scrollbar-width:none] md:backdrop-blur-xl [&::-webkit-scrollbar]:hidden ${
        compact ? 'shrink-0 p-0.5 sm:p-1' : 'max-w-full p-1'
      }`}
    >
      {items.map((item) => {
        const selected = value === item.id
        return (
          <button
            key={item.id}
            type="button"
            data-droplet-item={item.id}
            aria-pressed={selected}
            onClick={(event) => handleSegmentClick(event, item.id)}
            className={`relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-[color,transform] duration-200 ease-[var(--ease-liquid)] active:scale-[0.96] ${
              compact
                ? 'min-h-7 px-2 text-[11px] sm:min-h-8 sm:px-2.5 sm:text-xs'
                : 'min-h-9 px-3 text-xs sm:px-3.5 sm:text-[13px]'
            } ${
              selected
                ? 'text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {item.label}
          </button>
        )
      })}
    </LiquidDropletTrack>
  )
}

export function Tags({ items, lang }: { items: TechBadge[]; lang: Lang }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item.name}
          className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition duration-200 ease-[var(--ease-quint)] hover:-translate-y-0.5 active:scale-[0.96] sm:text-[13px] ${
            item.isBasic
              ? 'border-dashed border-[var(--dashed-border)] bg-[var(--accent-soft)] text-[var(--ink-primary)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <span>{item.name}</span>
          {item.isBasic && (
            <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
              · {UI_COPY.basicTag[lang]}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

export function CvLink({
  language,
  lang,
  children,
  className = primaryPill,
}: {
  language: Lang
  lang: Lang
  children: ReactNode
  className?: string
}) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'missing'>('idle')
  const cv = PROFILE.cv[language]
  const href = `${import.meta.env.BASE_URL}${cv.href.slice(1)}`

  useEffect(() => {
    setStatus('idle')
  }, [language])

  return (
    <div className="min-w-0">
      <a
        className={`group ${className}`}
        href={href}
        download={cv.filename}
        aria-busy={status === 'checking'}
        onClick={async (event) => {
          event.preventDefault()
          if (status === 'checking') return
          setStatus('checking')
          try {
            const response = await fetch(href)
            if (!response.ok) throw new Error()
            const file = await response.blob()
            if ((await file.slice(0, 5).text()) !== '%PDF-') throw new Error()
            const url = URL.createObjectURL(file)
            const link = document.createElement('a')
            link.href = url
            link.download = cv.filename
            link.click()
            window.setTimeout(() => URL.revokeObjectURL(url), 15000)
            setStatus('idle')
          } catch {
            setStatus('missing')
          }
        }}
      >
        {children}
      </a>
      <span
        role="status"
        className={
          status === 'idle'
            ? 'sr-only'
            : 'mt-2 block max-w-60 text-xs leading-snug text-[var(--ink-secondary)]'
        }
      >
        {status === 'missing'
          ? lang === 'vi'
            ? 'Chưa có tệp CV PDF trong thư mục public/cv/.'
            : 'CV PDF not yet uploaded to public/cv/.'
          : status === 'checking'
            ? lang === 'vi'
              ? 'Đang kiểm tra tệp…'
              : 'Checking file…'
            : ''}
      </span>
    </div>
  )
}

export function StudioHeader({
  lang,
  pillLang,
  setLang,
  theme,
  toggleTheme,
  active,
}: {
  lang: Lang
  pillLang?: Lang
  setLang: (lang: Lang) => void
  theme: Theme
  toggleTheme: (origin?: MouseEvent<HTMLButtonElement>) => void
  active: string
}) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY > 26 : false,
  )
  const [clientW, setClientW] = useState<number>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.clientWidth || window.innerWidth
      : 1440,
  )
  const [lockedTarget, setLockedTarget] = useState<string | null>(null)
  const [navPulseTick, setNavPulseTick] = useState(0)

  const scrolledRef = useRef(scrolled)
  scrolledRef.current = scrolled
  const maxScrollRef = useRef(1)
  const progressBarRef = useRef<HTMLSpanElement | null>(null)
  const lockTimerRef = useRef<number | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLAnchorElement>(null)
  const themeBtnRef = useRef<HTMLButtonElement>(null)
  const themeRingRef = useRef<HTMLSpanElement>(null)
  const themeIconRef = useRef<HTMLSpanElement>(null)
  const themeBtnAnimRef = useRef<Animation | null>(null)
  const themeRingAnimRef = useRef<Animation | null>(null)
  const themeIconAnimRef = useRef<Animation | null>(null)
  const motionOff = isMotionDisabled()

  useEffect(() => {
    return () => {
      themeBtnAnimRef.current?.cancel()
      themeRingAnimRef.current?.cancel()
      themeIconAnimRef.current?.cancel()
    }
  }, [])

  const handleThemeToggleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Pass event first so useTheme reads the exact unscaled button center (cx, cy)
    toggleTheme(event)

    themeBtnAnimRef.current?.cancel()
    themeRingAnimRef.current?.cancel()
    themeIconAnimRef.current?.cancel()
    themeBtnAnimRef.current = null
    themeRingAnimRef.current = null
    themeIconAnimRef.current = null

    if (isMotionDisabled()) return

    const btnEl = themeBtnRef.current
    const ringEl = themeRingRef.current
    const iconEl = themeIconRef.current

    if (btnEl && typeof btnEl.animate === 'function') {
      try {
        themeBtnAnimRef.current = btnEl.animate(
          [
            { transform: 'scale(1)', offset: 0 },
            { transform: 'scale(0.88)', offset: 0.22 },
            { transform: 'scale(1.08)', offset: 0.62 },
            { transform: 'scale(1)', offset: 1 },
          ],
          {
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          },
        )
      } catch {
        // ignore if WAAPI unavailable
      }
    }

    if (ringEl && typeof ringEl.animate === 'function') {
      try {
        themeRingAnimRef.current = ringEl.animate(
          [
            { opacity: 0.15, transform: 'scale(0.76)', offset: 0 },
            { opacity: 0.9, transform: 'scale(1.02)', offset: 0.34 },
            { opacity: 0, transform: 'scale(1.18)', offset: 1 },
          ],
          {
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          },
        )
      } catch {
        // ignore if WAAPI unavailable
      }
    }

    if (iconEl && typeof iconEl.animate === 'function') {
      try {
        themeIconAnimRef.current = iconEl.animate(
          [
            { opacity: 0.45, transform: 'rotate(-56deg) scale(0.72)', offset: 0 },
            { opacity: 1, transform: 'rotate(5deg) scale(1.06)', offset: 0.66 },
            { opacity: 1, transform: 'rotate(0deg) scale(1)', offset: 1 },
          ],
          {
            duration: 390,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          },
        )
      } catch {
        // ignore if WAAPI unavailable
      }
    }
  }

  // Zero-reflow passive scroll progress & morphing hysteresis (zero Framer Motion useScroll overhead)
  useEffect(() => {
    if (typeof window === 'undefined') return

    let scrollRaf: number | null = null

    const updateProgressDom = (y: number) => {
      const bar = progressBarRef.current
      if (!bar) return
      const progress = Math.min(1, Math.max(0, y / maxScrollRef.current))
      bar.style.transform = `scaleX(${progress.toFixed(4)})`
    }

    const syncMetrics = () => {
      const docEl = document.documentElement
      const nextW = docEl.clientWidth || window.innerWidth
      if (nextW > 0) {
        setClientW((prev) => (prev === nextW ? prev : nextW))
      }
      maxScrollRef.current = Math.max(1, docEl.scrollHeight - window.innerHeight)
      updateProgressDom(window.scrollY)
    }

    const handleScroll = () => {
      const y = window.scrollY
      const nextScrolled = scrolledRef.current ? y > 12 : y > 26
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled
        setScrolled(nextScrolled)
      }
      if (scrollRaf === null) {
        scrollRaf = window.requestAnimationFrame(() => {
          scrollRaf = null
          updateProgressDom(window.scrollY)
        })
      }
    }

    syncMetrics()
    handleScroll()

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', syncMetrics, { passive: true })

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncMetrics)
      ro.observe(document.documentElement)
      if (document.body) ro.observe(document.body)
    }

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', syncMetrics)
      ro?.disconnect()
      if (scrollRaf !== null) window.cancelAnimationFrame(scrollRaf)
    }
  }, [])

  // Release optimistic nav droplet lock early if user manually scrolls
  useEffect(() => {
    const releaseLock = () => {
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current)
        lockTimerRef.current = null
      }
      setLockedTarget(null)
    }
    window.addEventListener('wheel', releaseLock, { passive: true })
    window.addEventListener('touchstart', releaseLock, { passive: true })
    return () => {
      window.removeEventListener('wheel', releaseLock)
      window.removeEventListener('touchstart', releaseLock)
      if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    first.current?.focus()
    const query = window.matchMedia('(min-width: 1024px)')
    const resize = () => {
      if (query.matches) setOpen(false)
    }
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    query.addEventListener('change', resize)
    window.addEventListener('keydown', close)
    return () => {
      query.removeEventListener('change', resize)
      window.removeEventListener('keydown', close)
    }
  }, [open])

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    const target = document.getElementById(sectionId)
    if (!target) return
    event.preventDefault()

    // Lock target for 720ms & emit luminous water-droplet click pulse; never follow mouse hover
    setLockedTarget(sectionId)
    setNavPulseTick((n) => n + 1)
    if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current)
    lockTimerRef.current = window.setTimeout(() => {
      lockTimerRef.current = null
      setLockedTarget(null)
    }, 720)

    smoothScrollToElement(sectionId, 82, 560)
    window.history.replaceState(null, '', `#${sectionId}`)
  }

  const currentPillTarget = lockedTarget ?? active
  const activeLanguagePill = pillLang ?? lang
  const navWatchKey = NAV_SECTIONS.map((item) => `${item.id}:${item.label[lang]}`).join('|')

  // Compute morphing Top-Dock (wide, near-top, glassless) <-> Scrolled Floating Liquid Glass Capsule
  const isDesktop = clientW >= 1024
  const isTablet = clientW >= 640 && clientW < 1024
  const targetWidth = isDesktop
    ? scrolled
      ? Math.min(clientW - 24, 1280)
      : Math.min(clientW - 48, 1860)
    : isTablet
      ? scrolled
        ? clientW - 40
        : clientW - 24
      : scrolled
        ? clientW - 24
        : clientW - 16

  const targetY = isDesktop ? (scrolled ? 16 : 6) : isTablet ? (scrolled ? 16 : 6) : scrolled ? 12 : 4
  const targetPadX = isDesktop ? (scrolled ? 16 : 8) : isTablet ? (scrolled ? 16 : 8) : scrolled ? 10 : 6

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center">
      <a
        href="#main-content"
        className="btn-crystal pointer-events-auto sr-only focus:not-sr-only focus:absolute focus:top-20 focus:z-20 focus:rounded-full focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold"
      >
        {UI_COPY.skipToContent[lang]}
      </a>

      {/* Morphing Navigation Bar: Open Edge-Spread Top-Dock at scrollY=0 <-> Floating Liquid Glass Capsule on scroll */}
      <div
        data-testid="morphing-header-bar"
        data-scrolled={scrolled ? 'true' : 'false'}
        style={{
          maxWidth: `${targetWidth}px`,
          transform: `translate3d(0, ${targetY}px, 0)`,
          paddingLeft: `${targetPadX}px`,
          paddingRight: `${targetPadX}px`,
        }}
        className={`pointer-events-auto relative flex h-[56px] w-full items-center justify-between gap-1.5 rounded-full sm:h-[60px] sm:gap-2 ${
          motionOff
            ? ''
            : 'transition-[max-width,transform,padding] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {/* Outer Liquid Glass Capsule Shell — completely transparent at top, materializes smoothly when scrolled */}
        <div
          aria-hidden="true"
          data-testid="header-glass-shell"
          style={{
            opacity: scrolled ? 1 : 0,
            transform: scrolled ? 'scale(1)' : 'scale(0.988)',
          }}
          className={`liquid-header pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-full ${
            motionOff
              ? ''
              : 'transition-[opacity,transform] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-55"
            style={{ background: 'var(--glass-top-gleam)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-7 bottom-0 h-[1.5px] overflow-hidden rounded-full"
          >
            <span
              ref={progressBarRef}
              style={{ transform: 'scaleX(0)' }}
              className="block h-full origin-left bg-[var(--accent-primary)] shadow-[0_0_8px_var(--accent-primary)] will-change-transform"
            />
          </span>
        </div>

        <a
          href="#profile"
          onClick={(e) => handleNavClick(e, 'profile')}
          className="group flex min-h-10 min-w-0 items-center gap-2 whitespace-nowrap transition-transform duration-200 ease-[var(--ease-liquid)] active:scale-[0.98] sm:gap-2.5"
        >
          <span
            data-testid="header-profile-orb"
            className="btn-liquid-glass grid size-9 shrink-0 place-items-center rounded-full transition-transform duration-250 ease-[var(--ease-liquid)] group-hover:-translate-y-0.5"
          >
            <LiquidProfileIcon />
          </span>
          <span className="truncate text-[13.5px] font-semibold tracking-tight text-[var(--ink-primary)] min-[390px]:text-sm sm:text-[15px]">
            {PROFILE.name[lang]}
            <span className="hidden font-normal text-[var(--ink-muted)] sm:inline">
              {' '}
              · Portfolio
            </span>
          </span>
        </a>

        <LiquidDropletTrack
          as="nav"
          id="navbar-droplet"
          activeId={currentPillTarget}
          pulseTick={navPulseTick}
          watchKey={navWatchKey}
          aria-label={lang === 'vi' ? 'Điều hướng chính' : 'Main navigation'}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_SECTIONS.map((item) => {
            const isSelected = currentPillTarget === item.id
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-droplet-item={item.id}
                aria-current={isSelected ? 'location' : undefined}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`relative z-10 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition-[color,transform] duration-200 ease-[var(--ease-liquid)] active:scale-[0.96] aria-[current=location]:font-semibold aria-[current=location]:text-[var(--ink-primary)] ${
                  isSelected
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label[lang]}
              </a>
            )
          })}
        </LiquidDropletTrack>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Segments
            id="language-pill"
            label={lang === 'vi' ? 'Ngôn ngữ' : 'Language'}
            items={[
              { id: 'vi', label: 'VI' },
              { id: 'en', label: 'EN' },
            ]}
            value={activeLanguagePill}
            onChange={setLang}
            compact
          />
          <button
            ref={themeBtnRef}
            type="button"
            data-testid="theme-toggle"
            className="btn-liquid-glass relative grid size-9 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.93] sm:size-10"
            onClick={handleThemeToggleClick}
            aria-label={(theme === 'dark' ? UI_COPY.toggleThemeLight : UI_COPY.toggleThemeDark)[lang]}
          >
            <span
              ref={themeRingRef}
              aria-hidden="true"
              style={{
                opacity: 0,
                background:
                  'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.72) 0%, rgba(125,211,252,0.34) 52%, transparent 78%)',
              }}
              className="pointer-events-none absolute inset-[1px] rounded-full border border-sky-300/75"
            />
            <span ref={themeIconRef} className="relative z-10 grid place-items-center">
              {theme === 'dark' ? (
                <Sun size={16} strokeWidth={1.7} />
              ) : (
                <Moon size={16} strokeWidth={1.7} />
              )}
            </span>
          </button>
          <button
            ref={trigger}
            type="button"
            className="btn-liquid-glass grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.93] lg:hidden"
            aria-expanded={open}
            aria-controls="studio-menu"
            aria-label={lang === 'vi' ? 'Menu điều hướng' : 'Navigation menu'}
            onClick={() => setOpen(!open)}
          >
            <motion.span
              key={String(open)}
              initial={motionOff ? false : { rotate: -28, scale: 0.85 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            >
              {open ? <X size={16} strokeWidth={1.7} /> : <Menu size={16} strokeWidth={1.7} />}
            </motion.span>
          </button>
          <div className="relative hidden lg:block [&_[role=status]:not(.sr-only)]:absolute [&_[role=status]:not(.sr-only)]:top-12 [&_[role=status]:not(.sr-only)]:right-0 [&_[role=status]:not(.sr-only)]:w-max [&_[role=status]:not(.sr-only)]:rounded-xl [&_[role=status]:not(.sr-only)]:border [&_[role=status]:not(.sr-only)]:border-[var(--border-default)] [&_[role=status]:not(.sr-only)]:bg-[var(--bg-card-elevated)] [&_[role=status]:not(.sr-only)]:p-3 [&_[role=status]:not(.sr-only)]:shadow-xl">
            <CvLink
              language={lang}
              lang={lang}
              className="btn-crystal inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96]"
            >
              {PROFILE.cv[lang].navLabel}
              <Orb download />
            </CvLink>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="studio-menu"
            aria-label={lang === 'vi' ? 'Điều hướng di động' : 'Mobile navigation'}
            initial={motionOff ? false : { opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionOff ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            style={{ width: Math.min(clientW - 24, 640), marginTop: targetY + 8 }}
            className="liquid-header pointer-events-auto max-h-[calc(100dvh-88px)] overflow-x-hidden overflow-y-auto rounded-[24px] p-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_SECTIONS.map((item, index) => (
                <motion.a
                  ref={index === 0 ? first : undefined}
                  initial={motionOff ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: motionOff ? 0 : index * 0.04, duration: 0.24 }}
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    handleNavClick(e, item.id)
                    setOpen(false)
                  }}
                  className="flex min-h-11 items-center rounded-2xl px-4 text-sm font-semibold whitespace-nowrap text-[var(--ink-secondary)] transition duration-200 ease-[var(--ease-liquid)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.98] aria-[current=location]:bg-[var(--accent-soft)] aria-[current=location]:text-[var(--ink-primary)]"
                  aria-current={(lockedTarget ?? active) === item.id ? 'location' : undefined}
                >
                  {item.label[lang]}
                </motion.a>
              ))}
            </div>
            <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
              <CvLink language={lang} lang={lang} className={`${primaryPill} w-full`}>
                {PROFILE.cv[lang].heroLabel}
                <Orb download />
              </CvLink>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
