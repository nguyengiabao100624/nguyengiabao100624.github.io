import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'motion/react'
import { ArrowDownToLine, ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { NAV_SECTIONS, PROFILE, UI_COPY, type Lang, type TechBadge } from '@/data/portfolioData'
import type { Theme } from '@/hooks/useTheme'
import { LiquidDropletTrack, isMotionDisabled } from './LiquidDropletTrack'

export const shell = 'mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10'
export const chapter = 'relative py-[clamp(4.25rem,6.5vw,6.75rem)]'
export const heading =
  'text-balance text-[clamp(1.8rem,3.1vw,2.65rem)] leading-[1.15] font-bold tracking-[-0.03em] text-[var(--ink-primary)]'
export const prose =
  'text-pretty text-[clamp(0.95rem,0.92rem+0.18vw,1.03rem)] leading-[var(--body-leading)] text-[var(--ink-secondary)]'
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
 * reliably on Windows 11 regardless of OS `prefers-reduced-motion`, respecting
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
 * 3D Translucent Apple Liquid Glass Profile Silhouette Icon
 * Combines luminous inner water-bubble refraction + curved specular catchlights
 * with the portfolio's signature sapphire-azure optical glass palette.
 */
function LiquidProfileIcon() {
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="size-[24px] shrink-0 overflow-visible drop-shadow-[0_2px_4px_rgba(29,78,216,0.26)] transition-transform duration-300 ease-[var(--ease-liquid)] group-hover:scale-[1.07]"
    >
      <defs>
        <radialGradient id="lg-prof-head" cx="42%" cy="36%" r="64%" fx="34%" fy="28%">
          <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.98" />
          <stop offset="38%" stopColor="#bae6fd" stopOpacity="0.92" />
          <stop offset="76%" stopColor="#3b82f6" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="1" />
        </radialGradient>
        <radialGradient id="lg-prof-body" cx="46%" cy="44%" r="66%" fx="38%" fy="30%">
          <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.96" />
          <stop offset="42%" stopColor="#93c5fd" stopOpacity="0.90" />
          <stop offset="78%" stopColor="#2563eb" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#1e40af" stopOpacity="1" />
        </radialGradient>
        <linearGradient id="lg-prof-bevel" x1="16%" y1="6%" x2="84%" y2="94%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="48%" stopColor="#7dd3fc" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* 3D Liquid-Bubble Head Sphere */}
      <circle
        cx="18"
        cy="11.3"
        r="5.5"
        fill="url(#lg-prof-head)"
        stroke="url(#lg-prof-bevel)"
        strokeWidth="1.05"
      />
      {/* Upper-right curved glossy bubble highlight on head */}
      <path
        d="M 16.6 7.5 A 3.9 3.9 0 0 1 21.5 10.7"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.94"
      />
      {/* Subtle lower caustic rim reflection on head */}
      <path
        d="M 15.2 14.8 A 4.1 4.1 0 0 0 20.5 15.0"
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="0.85"
        strokeLinecap="round"
        opacity="0.76"
      />

      {/* 3D Liquid-Bubble Shoulder Dome */}
      <path
        d="M 6.9 26.2 C 7.3 21.0, 11.5 18.4, 18 18.4 C 24.5 18.4, 28.7 21.0, 29.1 26.2 C 29.25 27.8, 28.0 28.8, 26.2 28.8 L 9.8 28.8 C 8.0 28.8, 6.75 27.8, 6.9 26.2 Z"
        fill="url(#lg-prof-body)"
        stroke="url(#lg-prof-bevel)"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Sweeping glossy bubble catchlight along upper-right shoulder dome */}
      <path
        d="M 16.4 20.0 C 21.4 20.0, 25.2 22.0, 26.6 25.4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.92"
      />
      {/* Lower water-meniscus reflection along base */}
      <path
        d="M 10.8 27.3 L 25.2 27.3"
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.72"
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
  return (
    <LiquidDropletTrack
      id={id}
      activeId={value}
      pulseTick={pulseTick}
      watchKey={watchKey}
      role="group"
      aria-label={label}
      style={{ background: 'var(--segment-bg)' }}
      className={`liquid-segment-track inline-flex min-w-0 flex-wrap items-center gap-0.5 rounded-[22px] border border-[var(--segment-border)] p-1 backdrop-blur-xl ${
        compact ? '' : 'max-w-full'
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
            onClick={() => {
              setPulseTick((n) => n + 1)
              onChange(item.id)
            }}
            className={`relative z-10 inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-[color,transform] duration-200 ease-[var(--ease-liquid)] active:scale-[0.96] ${
              compact
                ? 'min-h-8 px-3 text-xs'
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
          className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.96] sm:text-[13px] ${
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
  setLang,
  theme,
  toggleTheme,
  active,
}: {
  lang: Lang
  setLang: (lang: Lang) => void
  theme: Theme
  toggleTheme: () => void
  active: string
}) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [lockedTarget, setLockedTarget] = useState<string | null>(null)
  const [navPulseTick, setNavPulseTick] = useState(0)
  const lockTimerRef = useRef<number | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLAnchorElement>(null)
  const motionOff = isMotionDisabled()
  const { scrollY, scrollYProgress } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24))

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
  const navWatchKey = NAV_SECTIONS.map((item) => `${item.id}:${item.label[lang]}`).join('|')

  return (
    <header className="fixed top-4 left-1/2 z-50 w-[min(calc(100%-24px),1280px)] -translate-x-1/2">
      <a
        href="#main-content"
        className="btn-crystal sr-only focus:not-sr-only focus:absolute focus:top-16 focus:z-20 focus:rounded-full focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold"
      >
        {UI_COPY.skipToContent[lang]}
      </a>

      {/* Detached Full-Pill Refined Apple visionOS Optical Glass Navigation Capsule */}
      <div className="liquid-header relative flex h-[60px] items-center justify-between gap-2 overflow-hidden rounded-full px-3 sm:px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-55"
          style={{ background: 'var(--glass-top-gleam)' }}
        />

        <a
          href="#profile"
          onClick={(e) => handleNavClick(e, 'profile')}
          className="group flex min-h-10 min-w-0 items-center gap-2.5 whitespace-nowrap transition-transform duration-200 ease-[var(--ease-liquid)] active:scale-[0.98]"
        >
          <span
            data-testid="header-profile-orb"
            className="btn-liquid-glass grid size-9 shrink-0 place-items-center rounded-full transition-transform duration-250 ease-[var(--ease-liquid)] group-hover:-translate-y-0.5"
          >
            <LiquidProfileIcon />
          </span>
          <span className="truncate text-sm font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[15px]">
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Segments
            id="language-pill"
            label={lang === 'vi' ? 'Ngôn ngữ' : 'Language'}
            items={[
              { id: 'vi', label: 'VI' },
              { id: 'en', label: 'EN' },
            ]}
            value={lang}
            onChange={setLang}
            compact
          />
          <button
            type="button"
            data-testid="theme-toggle"
            className="btn-liquid-glass grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.93] sm:size-10"
            onClick={toggleTheme}
            aria-label={(theme === 'dark' ? UI_COPY.toggleThemeLight : UI_COPY.toggleThemeDark)[lang]}
          >
            <motion.span
              key={theme}
              initial={motionOff ? false : { rotate: -48, scale: 0.72, opacity: 0.3 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            >
              {theme === 'dark' ? (
                <Sun size={16} strokeWidth={1.7} />
              ) : (
                <Moon size={16} strokeWidth={1.7} />
              )}
            </motion.span>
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
              key={lang}
              language={lang}
              lang={lang}
              className="btn-crystal inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96]"
            >
              {PROFILE.cv[lang].navLabel}
              <Orb download />
            </CvLink>
          </div>
        </div>

        {scrolled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-7 bottom-0 h-[1.5px] overflow-hidden rounded-full"
          >
            <motion.span
              style={{ scaleX: scrollYProgress }}
              className="block h-full origin-left bg-[var(--accent-primary)] shadow-[0_0_8px_var(--accent-primary)]"
            />
          </span>
        )}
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
            className="liquid-header mt-2.5 max-h-[calc(100dvh-96px)] overflow-auto rounded-[26px] p-3 lg:hidden"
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
              <CvLink key={lang} language={lang} lang={lang} className={`${primaryPill} w-full`}>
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
