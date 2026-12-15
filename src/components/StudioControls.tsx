import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react'
import { ArrowDownToLine, ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { NAV_SECTIONS, PROFILE, UI_COPY, type Lang, type TechBadge } from '@/data/portfolioData'
import type { Theme } from '@/hooks/useTheme'

export const shell = 'mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10'
export const chapter = 'relative py-[clamp(4.25rem,6.5vw,6.75rem)]'
export const heading =
  'text-balance text-[clamp(1.8rem,3.1vw,2.65rem)] leading-[1.15] font-bold tracking-[-0.03em] text-[var(--ink-primary)]'
export const prose =
  'text-pretty text-[clamp(0.95rem,0.92rem+0.18vw,1.03rem)] leading-[var(--body-leading)] text-[var(--ink-secondary)]'
export const pill =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95]'
export const primaryPill = `${pill} btn-crystal`
export const secondaryPill = `${pill} btn-liquid-glass`
export const glassPill = secondaryPill
export const iconButton =
  'btn-liquid-glass grid size-10 shrink-0 place-items-center rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.93] sm:size-11'

export const SPRING_TAB = {
  type: 'spring' as const,
  stiffness: 270,
  damping: 22,
  mass: 0.88,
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
          ? 'group-hover:translate-y-0.5'
          : 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
      }`}
    />
  )
}

/**
 * True Convex Liquid-Glass Water Droplet Pill:
 * Glides across tabs/nav items with elastic surface-tension stretch,
 * glossy top meniscus catchlight, and internal caustic light sweep.
 */
export function ActivePill({ id, pulseKey }: { id: string; pulseKey?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.span
      aria-hidden="true"
      layoutId={reduced ? undefined : id}
      transition={SPRING_TAB}
      style={{
        background: 'var(--droplet-bg)',
        borderColor: 'var(--droplet-border)',
        boxShadow: 'var(--droplet-shadow)',
      }}
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-full border backdrop-blur-md"
    >
      {/* Elastic Surface-Tension Stretch, Specular Meniscus & Concentric Water Ripple */}
      <motion.span
        key={pulseKey ?? 'static'}
        initial={reduced ? false : { scaleX: 1.22, scaleY: 0.84, opacity: 0.92 }}
        animate={reduced ? undefined : { scaleX: [1.22, 0.95, 1.02, 1], scaleY: [0.84, 1.05, 0.99, 1], opacity: 1 }}
        transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 block rounded-full"
      >
        <span
          className="absolute inset-x-2 top-[1px] block h-[1.5px] rounded-full"
          style={{ background: 'var(--droplet-glint)' }}
        />
        {!reduced && (
          <>
            <motion.span
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '170%', opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-y-0 left-0 block w-1/2 -skew-x-18 bg-gradient-to-r from-transparent via-white/70 to-transparent"
            />
            <motion.span
              initial={{ scale: 0.55, opacity: 0.7 }}
              animate={{ scale: 1.35, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 block rounded-full border border-white/65"
            />
          </>
        )}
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
  return (
    <div
      role="group"
      aria-label={label}
      style={{ background: 'var(--segment-bg)' }}
      className={`inline-flex min-w-0 flex-wrap items-center gap-0.5 rounded-full border border-[var(--border-subtle)] p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.18)] backdrop-blur-xl ${
        compact ? '' : 'max-w-full'
      }`}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={value === item.id}
          onClick={() => onChange(item.id)}
          className={`relative isolate inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-200 active:scale-[0.95] ${
            compact ? 'min-h-8 px-2.5 text-xs' : 'min-h-9 px-3 text-xs sm:px-3.5 sm:text-[13px]'
          } text-[var(--ink-muted)] hover:text-[var(--ink-primary)] aria-pressed:text-[var(--ink-primary)]`}
        >
          {value === item.id && <ActivePill id={id} pulseKey={value} />}
          {item.label}
        </button>
      ))}
    </div>
  )
}

export function Tags({ items, lang }: { items: TechBadge[]; lang: Lang }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item.name}
          className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md transition duration-200 hover:-translate-y-0.5 sm:text-[13px] ${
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
  const [hover, setHover] = useState<string | null>(null)
  const [lockedTarget, setLockedTarget] = useState<string | null>(null)
  const lockTimerRef = useRef<number | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLAnchorElement>(null)
  const reduced = useReducedMotion()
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

    // Immediately pull the water droplet across the capsule to the clicked tab
    setLockedTarget(sectionId)
    setHover(null)
    if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current)
    lockTimerRef.current = window.setTimeout(() => {
      lockTimerRef.current = null
      setLockedTarget(null)
    }, 850)

    const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 82)
    window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' })
    window.history.replaceState(null, '', `#${sectionId}`)
  }

  const currentPillTarget = hover ?? lockedTarget ?? active

  return (
    <header className="fixed top-4 left-1/2 z-50 w-[min(calc(100%-24px),1280px)] -translate-x-1/2">
      <a
        href="#main-content"
        className="btn-crystal sr-only focus:not-sr-only focus:absolute focus:top-16 focus:z-20 focus:rounded-full focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold"
      >
        {UI_COPY.skipToContent[lang]}
      </a>

      {/* Detached Full-Pill Crystal Liquid Glass Navigation Capsule */}
      <div className="liquid-header relative flex h-[60px] items-center justify-between gap-2 overflow-hidden rounded-full px-3 sm:px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px]"
          style={{ background: 'var(--glass-top-gleam)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-7 w-[44%] -translate-x-1/2 opacity-80 blur-[6px]"
          style={{ background: 'var(--glass-top-hotspot)' }}
        />

        <a
          href="#profile"
          onClick={(e) => handleNavClick(e, 'profile')}
          className="flex min-h-10 min-w-0 items-center gap-2.5 whitespace-nowrap"
        >
          <span className="btn-liquid-glass grid size-9 shrink-0 place-items-center rounded-full font-mono text-xs font-bold tracking-tight text-[var(--ink-primary)]">
            GB
          </span>
          <span className="truncate text-sm font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[15px]">
            {PROFILE.name[lang]}
            <span className="hidden font-normal text-[var(--ink-muted)] sm:inline">
              {' '}
              · Portfolio
            </span>
          </span>
        </a>

        <nav
          aria-label={lang === 'vi' ? 'Điều hướng chính' : 'Main navigation'}
          onMouseLeave={() => setHover(null)}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_SECTIONS.map((item) => {
            const isSelected = (lockedTarget ?? active) === item.id
            const showDroplet = currentPillTarget === item.id
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isSelected ? 'location' : undefined}
                onMouseEnter={() => setHover(item.id)}
                onClick={(e) => handleNavClick(e, item.id)}
                className="relative isolate inline-flex h-9 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors duration-200 hover:text-[var(--ink-primary)] active:scale-[0.95] aria-[current=location]:font-semibold aria-[current=location]:text-[var(--ink-primary)]"
              >
                {showDroplet && <ActivePill id="navbar-droplet" pulseKey={currentPillTarget} />}
                {item.label[lang]}
              </a>
            )
          })}
        </nav>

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
            className="btn-liquid-glass grid size-9 shrink-0 place-items-center rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.92] sm:size-10"
            onClick={toggleTheme}
            aria-label={(theme === 'dark' ? UI_COPY.toggleThemeLight : UI_COPY.toggleThemeDark)[lang]}
          >
            <motion.span
              key={theme}
              initial={reduced ? false : { rotate: -48, scale: 0.72, opacity: 0.3 }}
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
            className="btn-liquid-glass grid size-9 shrink-0 place-items-center rounded-full text-[var(--ink-primary)] transition active:scale-[0.93] lg:hidden"
            aria-expanded={open}
            aria-controls="studio-menu"
            aria-label={lang === 'vi' ? 'Menu điều hướng' : 'Navigation menu'}
            onClick={() => setOpen(!open)}
          >
            <motion.span
              key={String(open)}
              initial={reduced ? false : { rotate: -28, scale: 0.85 }}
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
              className="btn-crystal inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95]"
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
            initial={reduced ? false : { opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="liquid-header mt-2.5 max-h-[calc(100dvh-96px)] overflow-auto rounded-[26px] p-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_SECTIONS.map((item, index) => (
                <motion.a
                  ref={index === 0 ? first : undefined}
                  initial={reduced ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: reduced ? 0 : index * 0.04, duration: 0.24 }}
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    handleNavClick(e, item.id)
                    setOpen(false)
                  }}
                  className="flex min-h-11 items-center rounded-2xl px-4 text-sm font-semibold whitespace-nowrap text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] aria-[current=location]:bg-[var(--accent-soft)] aria-[current=location]:text-[var(--ink-primary)]"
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
