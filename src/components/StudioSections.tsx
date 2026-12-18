import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useSpring,
} from 'motion/react'
import {
  ArrowDownToLine,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Factory,
  Globe,
  Layers,
  Mail,
  Maximize2,
  Phone,
  Terminal,
} from 'lucide-react'
import {
  CAREER_OBJECTIVES,
  EDUCATION,
  INTERNSHIP,
  PROFILE,
  PROJECTS,
  SKILL_CATEGORIES,
  UI_COPY,
  type GalleryItem,
  type Lang,
  type ProjectItem,
} from '@/data/portfolioData'
import type { CopyKey } from '@/hooks/useCopyFeedback'
import { GitHubIcon, LinkedInIcon } from './BrandIcons'
import HardwareImage from './HardwareImage'
import {
  BitlineAudioDspMonitor,
  Healthy365MicroMonitor,
  MazeSolverMicroGrid,
  ShcarePcgMonitor,
  XeOmFaceArMicroStudio,
} from './HardwareTelemetry'
import LiquidGlassCard from './LiquidGlassCard'
import {
  Beacon,
  CvLink,
  Orb,
  SectionPill,
  Segments,
  Tags,
  chapter,
  heading,
  iconButton,
  primaryPill,
  prose,
  secondaryPill,
  shell,
} from './StudioControls'

type LanguageProps = { lang: Lang }
type ContactProps = LanguageProps & {
  copied: CopyKey | null
  copy: (key: CopyKey, value: string, message: string, failure: string) => void
}
type OpenGallery = (items: GalleryItem[], index: number) => void

const external = { target: '_blank', rel: 'noopener noreferrer' }
const soft = 'text-[var(--ink-secondary)]'
const meta = 'font-mono text-xs sm:text-sm tabular-nums text-[var(--ink-muted)]'
const REVEAL_EASE = [0.22, 1, 0.36, 1] as const

let activeAnchorScrollRaf = 0

function smoothScrollToSection(event: MouseEvent<HTMLAnchorElement>, sectionId: string) {
  const target = document.getElementById(sectionId)
  if (!target) return
  event.preventDefault()

  if (activeAnchorScrollRaf) {
    window.cancelAnimationFrame(activeAnchorScrollRaf)
    activeAnchorScrollRaf = 0
  }

  const startY = window.scrollY
  const targetY =
    sectionId === 'profile'
      ? 0
      : Math.max(0, target.getBoundingClientRect().top + window.scrollY - 82)

  window.history.replaceState(null, '', `#${sectionId}`)

  if (
    document.documentElement.getAttribute('data-motion') === 'off' ||
    Math.abs(targetY - startY) < 2
  ) {
    window.scrollTo(0, targetY)
    return
  }

  const duration = 560
  const startTime = performance.now()

  const cancelOnUserInput = () => {
    if (activeAnchorScrollRaf) {
      window.cancelAnimationFrame(activeAnchorScrollRaf)
      activeAnchorScrollRaf = 0
    }
    cleanupListeners()
  }

  const cleanupListeners = () => {
    window.removeEventListener('wheel', cancelOnUserInput)
    window.removeEventListener('touchstart', cancelOnUserInput)
  }

  window.addEventListener('wheel', cancelOnUserInput, { passive: true })
  window.addEventListener('touchstart', cancelOnUserInput, { passive: true })

  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / duration)
    const eased = 1 - Math.pow(1 - t, 3)
    window.scrollTo(0, startY + (targetY - startY) * eased)
    if (t < 1) {
      activeAnchorScrollRaf = window.requestAnimationFrame(step)
    } else {
      activeAnchorScrollRaf = 0
      cleanupListeners()
    }
  }

  activeAnchorScrollRaf = window.requestAnimationFrame(step)
}

function useMotionOff(): boolean {
  const [motionOff, setMotionOff] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-motion') === 'off'
      : false,
  )

  useEffect(() => {
    const sync = () => {
      setMotionOff(document.documentElement.getAttribute('data-motion') === 'off')
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    return () => observer.disconnect()
  }, [])

  return motionOff
}

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const motionOff = useMotionOff()
  return (
    <motion.div
      initial={motionOff ? false : { opacity: 0, y: 20, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.5, delay: motionOff ? 0 : delay, ease: REVEAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function MetricBadgeCounter({ badge }: { badge: string }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const motionOff = useMotionOff()
  const animatedRef = useRef(false)
  const match = badge.match(/^(\d+)(.*)$/)
  const hasNumber = Boolean(match)
  const target = match ? Number(match[1]) : 0
  const suffix = match ? match[2] : ''
  const padZero = badge.startsWith('0') && badge.length === 2
  const [display, setDisplay] = useState(badge)

  useEffect(() => {
    if (!inView || motionOff || !hasNumber || animatedRef.current) return
    animatedRef.current = true
    let raf = 0
    const start = performance.now()
    const duration = 640
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const val = Math.max(1, Math.round(eased * target))
      const formatted = padZero ? String(val).padStart(2, '0') : String(val)
      setDisplay(t >= 1 ? badge : `${formatted}${suffix}`)
      if (t < 1) raf = window.requestAnimationFrame(step)
    }
    raf = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(raf)
  }, [inView, motionOff, hasNumber, target, suffix, padZero, badge])

  return (
    <span
      ref={ref}
      className="grid size-10 shrink-0 place-items-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] font-mono text-xs font-bold text-[var(--accent-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] tabular-nums sm:size-11 sm:text-sm"
    >
      {display}
    </span>
  )
}

function copyValue({ lang, copy }: ContactProps, key: CopyKey) {
  copy(
    key,
    key === 'email' ? PROFILE.email : PROFILE.phone[lang],
    (key === 'email' ? UI_COPY.copiedEmailToast : UI_COPY.copiedPhoneToast)[lang],
    lang === 'vi'
      ? 'Không thể sao chép tự động. Bạn có thể chọn và sao chép thông tin thủ công.'
      : 'Could not copy automatically. You can select and copy the contact details manually.',
  )
}

function SocialLinks({
  lang,
  variant = 'hero',
}: LanguageProps & { variant?: 'hero' | 'contact' }) {
  const items =
    variant === 'contact'
      ? [
          { title: 'GitHub', href: PROFILE.github, Icon: GitHubIcon, opens: true },
          { title: 'LinkedIn', href: PROFILE.linkedin, Icon: LinkedInIcon, opens: true },
          { title: 'shcare.web.app', href: PROFILE.shcareLive, Icon: ArrowUpRight, opens: true },
          { title: PROFILE.domain, href: PROFILE.domainUrl, Icon: Globe, opens: true },
        ]
      : [
          { title: 'GitHub', href: PROFILE.github, Icon: GitHubIcon, opens: true },
          { title: 'LinkedIn', href: PROFILE.linkedin, Icon: LinkedInIcon, opens: true },
          { title: PROFILE.email, href: `mailto:${PROFILE.email}`, Icon: Mail, opens: false },
          {
            title: PROFILE.phone[lang],
            href: `tel:${PROFILE.phone.rawTel}`,
            Icon: Phone,
            opens: false,
          },
        ]

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
      {items.map(({ title, href, Icon, opens }) => (
        <a
          key={href}
          href={href}
          {...(opens ? external : {})}
          className="liquid-contact-pill group inline-flex min-h-9 max-w-full items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[11.5px] font-medium transition duration-200 hover:-translate-y-0.5 active:scale-[0.96] sm:px-3.5 sm:text-[13px]"
        >
          <Icon
            className="size-3.5 shrink-0 text-[var(--accent-text)] transition-transform duration-200 group-hover:scale-110"
            strokeWidth={1.75}
          />
          <span className="truncate">{title}</span>
        </a>
      ))}
    </div>
  )
}

/* ==========================================================================
   1. HERO SECTION — Editorial Apple Liquid Glass Profile Split
   ========================================================================== */
export function StudioHero(props: ContactProps) {
  const { lang, copied } = props
  const motionOff = useMotionOff()
  const avatar = PROFILE.avatar

  const rawPX = useMotionValue(0)
  const rawPY = useMotionValue(0)
  const pRotX = useSpring(rawPX, { stiffness: 180, damping: 22 })
  const pRotY = useSpring(rawPY, { stiffness: 180, damping: 22 })

  const handlePortraitMove = (event: PointerEvent<HTMLDivElement>) => {
    if (motionOff || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const nx = (event.clientX - rect.left) / rect.width - 0.5
    const ny = (event.clientY - rect.top) / rect.height - 0.5
    rawPY.set(nx * 5.5)
    rawPX.set(-ny * 4.8)
  }

  const handlePortraitLeave = () => {
    rawPX.set(0)
    rawPY.set(0)
  }

  return (
    <section
      id="profile"
      tabIndex={-1}
      className={`${shell} flex min-h-[calc(100dvh-16px)] flex-col justify-center pt-20 pb-10 sm:pt-28 sm:pb-12 lg:pt-32 lg:pb-14`}
    >
      <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-12 xl:gap-12">
        <div className="min-w-0 lg:col-span-7">
          <motion.div
            initial={motionOff ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.46, ease: REVEAL_EASE }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <span className="btn-liquid-glass inline-flex max-w-full items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs leading-snug font-semibold text-[var(--ink-primary)] sm:rounded-full sm:py-1.5 sm:text-sm">
              <Beacon pulse />
              <span>{PROFILE.statusGoal[lang]}</span>
              <span className="hidden font-mono text-xs font-normal text-[var(--ink-muted)] sm:inline">
                · {PROFILE.coordinates[lang]}
              </span>
            </span>
          </motion.div>

          <motion.p
            initial={motionOff ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: motionOff ? 0 : 0.05, ease: REVEAL_EASE }}
            className="mt-5 text-base font-semibold tracking-tight text-[var(--ink-muted)] sm:mt-6 sm:text-xl"
          >
            {PROFILE.heroGreeting[lang]}
          </motion.p>

          <motion.h1
            initial={motionOff ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.54, delay: motionOff ? 0 : 0.1, ease: REVEAL_EASE }}
            className="mt-1 text-balance text-[clamp(2.15rem,8.5vw,4.6rem)] leading-[1.06] font-extrabold tracking-[-0.038em] text-[var(--ink-primary)]"
          >
            {PROFILE.name[lang]}
          </motion.h1>

          <motion.p
            initial={motionOff ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: motionOff ? 0 : 0.18, ease: REVEAL_EASE }}
            className="mt-3 text-pretty text-base font-bold tracking-tight text-[var(--accent-text)] sm:mt-3.5 sm:text-2xl"
          >
            {PROFILE.roleSubtitle[lang]}
          </motion.p>

          <motion.p
            initial={motionOff ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: motionOff ? 0 : 0.24, ease: REVEAL_EASE }}
            className={`${prose} mt-3.5 max-w-[60ch] sm:mt-4`}
          >
            {PROFILE.shortIntro[lang]}
          </motion.p>

          <motion.div
            initial={motionOff ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: motionOff ? 0 : 0.3, ease: REVEAL_EASE }}
            className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-start sm:gap-3"
          >
            <div className="w-full sm:w-auto [&>div]:w-full sm:[&>div]:w-auto">
              <CvLink language={lang} lang={lang} className={`${primaryPill} w-full sm:w-auto`}>
                {PROFILE.cv[lang].heroLabel}
                <Orb download />
              </CvLink>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 sm:contents">
              <a
                href="#projects"
                onClick={(e) => smoothScrollToSection(e, 'projects')}
                className={`group ${secondaryPill} w-full px-2.5 text-[12.5px] whitespace-nowrap sm:w-auto sm:px-5 sm:text-sm`}
              >
                {UI_COPY.exploreShcare[lang]}
                <Orb />
              </a>
              <button
                type="button"
                className={`${secondaryPill} w-full px-2.5 text-[12.5px] whitespace-nowrap sm:w-auto sm:px-5 sm:text-sm`}
                onClick={() => copyValue(props, 'email')}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={copied === 'email' ? 'checked' : 'copy'}
                    initial={motionOff ? false : { scale: 0.65, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={motionOff ? undefined : { scale: 0.65, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="inline-flex shrink-0"
                  >
                    {copied === 'email' ? (
                      <Check
                        size={15}
                        strokeWidth={2.1}
                        className="text-[var(--telemetry-emerald)]"
                      />
                    ) : (
                      <Copy size={15} strokeWidth={1.65} />
                    )}
                  </motion.span>
                </AnimatePresence>
                {(copied === 'email' ? UI_COPY.copied : UI_COPY.copyEmail)[lang]}
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={motionOff ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.55, delay: motionOff ? 0 : 0.36 }}
            className="mt-5 sm:mt-6"
          >
            <SocialLinks lang={lang} variant="hero" />
          </motion.div>
        </div>

        {/* Right 5 Cols — Refined Double-Bezel Optical Portrait Frame (Zero FBO Blur) */}
        <motion.div
          initial={motionOff ? false : { opacity: 0, y: 22, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.64, delay: motionOff ? 0 : 0.12, ease: REVEAL_EASE }}
          onPointerMove={handlePortraitMove}
          onPointerLeave={handlePortraitLeave}
          style={
            motionOff
              ? undefined
              : {
                  rotateX: pRotX,
                  rotateY: pRotY,
                  transformPerspective: 1100,
                }
          }
          className="mx-auto w-full max-w-[456px] lg:col-span-5 lg:ml-auto lg:max-w-[468px]"
        >
          <div className="portrait-bezel relative overflow-hidden rounded-[28px] p-2 sm:rounded-[30px] sm:p-3">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 z-10 h-px opacity-60"
              style={{ background: 'var(--glass-top-gleam)' }}
            />
            <figure className="relative aspect-[4/4.35] overflow-hidden rounded-[20px] bg-[#0b1220] sm:rounded-[22px]">
              <HardwareImage
                src={avatar.src}
                fallbackSrc={avatar.fallbackSrc}
                filename={avatar.filename}
                alt={avatar.alt[lang]}
                lang={lang}
                variant="avatar"
                imgClassName="object-cover object-top"
                eager
              />
              {/* Periodic Subtle Crystal Sheen Sweeping Across Glass Portrait */}
              <div
                aria-hidden="true"
                className="animate-portrait-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-[42%] bg-gradient-to-r from-transparent via-white/25 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#060a11]/85 via-[#060a11]/25 to-transparent"
              />

              {/* Floating Frosted Liquid Glass Telemetry Dock */}
              <figcaption className="photo-chip-glass absolute inset-x-2.5 bottom-2.5 z-20 rounded-[16px] px-3 py-2.5 sm:inset-x-3.5 sm:bottom-3.5 sm:rounded-[18px] sm:px-4 sm:py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[10.5px] font-medium tracking-wider text-slate-300 uppercase tabular-nums sm:text-[11px]">
                      IUH · IoT &amp; AI · 2027
                    </p>
                    <p className="mt-0.5 text-[13px] font-semibold text-white sm:text-sm">
                      {avatar.thesisStatus[lang]}
                    </p>
                  </div>
                  <a
                    href={PROFILE.shcareLive}
                    {...external}
                    className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/24 bg-white/14 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300 transition hover:border-white/45 hover:bg-white/20 active:scale-[0.95] sm:px-3 sm:text-xs"
                  >
                    <Beacon pulse />
                    shcare.web.app
                    <ArrowUpRight size={13} strokeWidth={1.8} />
                  </a>
                </div>
              </figcaption>
            </figure>
          </div>
        </motion.div>
      </div>

      {/* 3 Luminous Proof Capsules with Animated Count-Up & Subtle Tilt */}
      <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4 lg:mt-14">
        {PROFILE.heroMetrics.map((metric, idx) => (
          <Reveal key={metric.value.en} delay={0.18 + idx * 0.08}>
            <LiquidGlassCard className="h-full rounded-[22px] hover:-translate-y-1">
              <div className="flex items-center gap-3.5 px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4.5">
                <MetricBadgeCounter badge={metric.badge} />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums sm:text-[17px]">
                    {metric.value[lang]}
                  </p>
                  <p className={`mt-0.5 text-xs leading-snug sm:text-[13px] ${soft}`}>
                    {metric.label[lang]}
                  </p>
                </div>
              </div>
            </LiquidGlassCard>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ==========================================================================
   2 & 3. PROJECTS SECTION — Shcare Flagship Case Study + Hands-on Projects
   ========================================================================== */
function ProjectLinks({
  project,
  lang,
  crystalDemo = false,
}: {
  project: ProjectItem
  lang: Lang
  crystalDemo?: boolean
}) {
  return (
    <>
      {project.links.map((link) => {
        const useCrystal = crystalDemo && link.kind === 'demo'
        return (
          <a
            key={link.url}
            href={link.url}
            {...external}
            className={`group ${useCrystal ? primaryPill : secondaryPill} px-4 text-[13px] sm:px-5 sm:text-sm`}
          >
            {link.kind === 'release' ? (
              <ArrowDownToLine
                size={15}
                strokeWidth={1.75}
                className="shrink-0 transition-transform duration-200 group-hover:translate-y-0.5"
              />
            ) : link.kind === 'demo' ? (
              <Beacon pulse />
            ) : (
              <GitHubIcon className="size-4 shrink-0" />
            )}
            {link.label[lang]}
            {link.kind !== 'release' && (
              <ArrowUpRight
                size={15}
                strokeWidth={1.8}
                className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            )}
          </a>
        )
      })}
    </>
  )
}

export function StudioProjects({
  lang,
  openGallery,
  openCase,
}: LanguageProps & { openGallery: OpenGallery; openCase: (project: ProjectItem) => void }) {
  const flagship = PROJECTS[0]
  const gallery = flagship.gallery ?? []
  const [photoState, setPhotoState] = useState<{ id: string; dir: 1 | -1; seq: number }>({
    id: gallery[0]?.id ?? 'shcare-pcb-fab',
    dir: 1,
    seq: 0,
  })
  const [stage, setStage] = useState<string | null>('01')
  const [projectFilter, setProjectFilter] = useState<'all' | 'iot' | 'dsp' | 'ai'>('all')
  const motionOff = useMotionOff()

  const photoIndex = Math.max(
    gallery.findIndex((item) => item.id === photoState.id),
    0,
  )
  const media = gallery[photoIndex]

  const selectPhotoByIndex = (nextIdx: number, explicitDir?: 1 | -1) => {
    const item = gallery[nextIdx]
    if (!item || item.id === photoState.id) return
    const dir: 1 | -1 = explicitDir ?? (nextIdx >= photoIndex ? 1 : -1)
    setPhotoState((prev) => ({ id: item.id, dir, seq: prev.seq + 1 }))
  }

  const handlePhotoChange = (nextId: string) => {
    if (nextId === photoState.id) return
    const nextIdx = gallery.findIndex((item) => item.id === nextId)
    if (nextIdx < 0) return
    selectPhotoByIndex(nextIdx)
  }

  const secondary = PROJECTS.slice(1)
  const secondaryProjects =
    projectFilter === 'all'
      ? secondary
      : secondary.filter((p) => p.category === projectFilter)

  return (
    <section id="projects" tabIndex={-1} className={chapter}>
      <div className={shell}>
        {/* SECTION 2: SHCARE FLAGSHIP HARDWARE CASE STUDY */}
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-5 sm:gap-6">
            <div className="min-w-0 max-w-3xl">
              {flagship.badge && (
                <SectionPill beacon pulse className="mb-3.5">
                  {flagship.badge[lang]}
                </SectionPill>
              )}
              <h2 className={heading}>{flagship.title[lang]}</h2>
              {flagship.overview && (
                <p className={`${prose} mt-3 max-w-[66ch] sm:mt-3.5`}>
                  {flagship.overview[lang]}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <ProjectLinks project={flagship} lang={lang} crystalDemo />
            </div>
          </div>
        </Reveal>

        <div className="mt-7 grid items-start gap-5 sm:mt-8 sm:gap-6 lg:grid-cols-12 lg:items-stretch xl:gap-7">
          {/* Left 7 Cols — Unified Flush-Bezel 5-Tab Liquid Glass Hardware Exhibition Stage */}
          <Reveal delay={0.05} className="flex min-w-0 flex-col lg:col-span-7">
            <figure className="flex flex-1 flex-col">
              <LiquidGlassCard
                data-testid="shcare-left-stage-card"
                className="flex flex-1 flex-col rounded-[24px] sm:rounded-[26px] [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col"
                interactive={false}
                tilt={false}
              >
                <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
                  <div className="w-full min-w-0 max-w-full">
                    <Segments
                      id="hardware-views"
                      label={lang === 'vi' ? 'Góc nhìn phần cứng' : 'Hardware views'}
                      items={gallery.map((item) => ({ id: item.id, label: item.shortLabel[lang] }))}
                      value={photoState.id}
                      onChange={handlePhotoChange}
                    />
                  </div>

                  <div
                    className={`group/stage relative mt-2.5 aspect-[16/11] min-h-[225px] w-full flex-1 overflow-hidden rounded-[16px] border border-[var(--border-subtle)] transition-colors duration-350 sm:mt-3 sm:aspect-auto sm:min-h-[380px] sm:rounded-[18px] lg:min-h-[410px] ${
                      media.lightPaperBackdrop ? 'schematic-paper' : 'bg-[#09101b]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openGallery(gallery, photoIndex)}
                      aria-label={`${UI_COPY.inspectZoom[lang]}: ${media.shortLabel[lang]}`}
                      className="block h-full w-full text-left"
                    >
                      <AnimatePresence mode="popLayout" initial={false} custom={photoState.dir}>
                        <motion.div
                          key={media.id}
                          custom={photoState.dir}
                          variants={
                            motionOff
                              ? undefined
                              : {
                                  enter: (dir: number) => ({
                                    opacity: 0,
                                    x: dir * 64,
                                    scale: 1.035,
                                  }),
                                  center: {
                                    opacity: 1,
                                    x: 0,
                                    scale: 1,
                                  },
                                  exit: (dir: number) => ({
                                    opacity: 0,
                                    x: -dir * 58,
                                    scale: 0.96,
                                  }),
                                }
                          }
                          initial={motionOff ? false : 'enter'}
                          animate={motionOff ? undefined : 'center'}
                          exit={motionOff ? undefined : 'exit'}
                          transition={{
                            x: { type: 'spring', stiffness: 245, damping: 25, mass: 0.86 },
                            scale: { type: 'spring', stiffness: 260, damping: 26 },
                            opacity: { duration: 0.24 },
                          }}
                          className={`absolute inset-0 ${
                            media.lightPaperBackdrop ? 'p-1.5' : 'p-1.5 sm:p-3'
                          }`}
                        >
                          <HardwareImage
                            src={media.src}
                            fallbackSrc={media.fallbackSrc}
                            filename={media.filename}
                            lang={lang}
                            alt={media.caption[lang]}
                            variant={media.category}
                            specTag={media.specTag}
                            lightPaperBackdrop={media.lightPaperBackdrop}
                            imgClassName="object-contain transition-transform duration-500 ease-[var(--ease-quint)] group-hover/stage:scale-[1.025]"
                            eager
                          />
                        </motion.div>
                      </AnimatePresence>
                    </button>

                    {/* Always-Visible Prev / Next Liquid Glass Arrow Orbs */}
                    <button
                      type="button"
                      data-testid="shcare-prev-orb"
                      onClick={() => {
                        const prevIdx = (photoIndex - 1 + gallery.length) % gallery.length
                        selectPhotoByIndex(prevIdx, -1)
                      }}
                      aria-label={UI_COPY.prevPhoto[lang]}
                      className="photo-chip-glass absolute top-1/2 left-2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full opacity-90 transition duration-200 hover:scale-110 hover:opacity-100 active:scale-90 sm:left-3 sm:size-10"
                    >
                      <ChevronLeft size={16} strokeWidth={1.85} />
                    </button>
                    <button
                      type="button"
                      data-testid="shcare-next-orb"
                      onClick={() => {
                        const nextIdx = (photoIndex + 1) % gallery.length
                        selectPhotoByIndex(nextIdx, 1)
                      }}
                      aria-label={UI_COPY.nextPhoto[lang]}
                      className="photo-chip-glass absolute top-1/2 right-2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full opacity-90 transition duration-200 hover:scale-110 hover:opacity-100 active:scale-90 sm:right-3 sm:size-10"
                    >
                      <ChevronRight size={16} strokeWidth={1.85} />
                    </button>

                    {/* Directional Liquid-Lens Meniscus Shimmer Wave (Pure GPU Transform + Opacity) */}
                    {!motionOff && photoState.seq > 0 && (
                      <motion.div
                        key={`wave-${photoState.seq}`}
                        aria-hidden="true"
                        initial={{
                          x: photoState.dir > 0 ? '-115%' : '115%',
                          opacity: 0,
                        }}
                        animate={{
                          x: photoState.dir > 0 ? '135%' : '-135%',
                          opacity: [0, 0.86, 0.62, 0],
                        }}
                        transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
                        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[44%] -skew-x-12 rounded-full"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(186,230,253,0.22) 28%, rgba(255,255,255,0.60) 50%, rgba(56,189,248,0.20) 72%, transparent 100%)',
                        }}
                      />
                    )}
                  </div>

                  {/* Unified Bottom Stage Footer: Spec + 5-Dot Pagination + Zoom + Live Caption */}
                  <div className="mt-2.5 flex flex-col gap-2 px-1 pt-0.5 sm:px-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <span className="w-full truncate font-mono text-[11.5px] font-medium tracking-wide text-[var(--ink-muted)] tabular-nums sm:w-auto sm:min-w-0 sm:flex-1 sm:text-xs">
                        {media.specTag ?? media.shortLabel[lang]}
                      </span>

                      <div className="flex w-full items-center justify-between gap-2.5 sm:w-auto sm:justify-end">
                        <div
                          role="group"
                          aria-label={
                            lang === 'vi' ? 'Chỉ báo trang ảnh Shcare' : 'Shcare photo pagination'
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 py-1.5"
                        >
                          {gallery.map((item, idx) => {
                            const isCurrent = idx === photoIndex
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={isCurrent}
                                aria-label={`${idx + 1} / ${gallery.length}: ${item.shortLabel[lang]}`}
                                onClick={() => selectPhotoByIndex(idx)}
                                className={`h-2 rounded-full transition-all duration-300 ease-[var(--ease-liquid)] active:scale-90 ${
                                  isCurrent
                                    ? 'w-6 bg-[var(--accent-primary)] shadow-[0_0_10px_var(--wave-glow)]'
                                    : 'w-2 bg-[var(--ink-muted)]/35 hover:bg-[var(--ink-muted)]/70'
                                }`}
                              />
                            )
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => openGallery(gallery, photoIndex)}
                          className="btn-liquid-glass inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[var(--ink-primary)] transition duration-200 hover:-translate-y-0.5 active:scale-95"
                        >
                          <Maximize2 size={13} strokeWidth={1.7} />
                          {UI_COPY.inspectZoom[lang]}
                        </button>
                      </div>
                    </div>

                    <figcaption
                      aria-live="polite"
                      className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[12.5px] text-[var(--ink-secondary)] sm:text-[13px]"
                    >
                      <span>{media.caption[lang]}</span>
                      <span className={meta}>
                        {photoIndex + 1} / {gallery.length}
                      </span>
                    </figcaption>
                  </div>
                </div>
              </LiquidGlassCard>
            </figure>
          </Reveal>

          {/* Right 5 Cols — Flush Top/Bottom 60fps PCG Oscilloscope + 4-Stage Pipeline */}
          <Reveal delay={0.05} className="flex min-w-0 flex-col gap-4 sm:gap-4.5 lg:col-span-5">
            <ShcarePcgMonitor lang={lang} />

            <LiquidGlassCard
              data-testid="shcare-arch-card"
              className="flex flex-1 flex-col rounded-[24px] [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col"
            >
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="mb-3 text-base font-bold tracking-tight text-[var(--ink-primary)] sm:text-lg">
                  {UI_COPY.caseStudyArchitecture[lang]}
                </h3>
                <div>
                  {flagship.architectureStages?.map((item) => {
                    const expanded = stage === item.step
                    return (
                      <div key={item.step} className="border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`stage-${item.step}`}
                          onClick={() => setStage(expanded ? null : item.step)}
                          className="flex min-h-11 w-full items-center gap-3 py-2 text-left text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-text)]"
                        >
                          <span
                            className={`grid size-7 shrink-0 place-items-center rounded-lg font-mono text-xs font-bold tabular-nums transition ${
                              expanded
                                ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_16px_var(--wave-glow)]'
                                : 'border border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--ink-muted)]'
                            }`}
                          >
                            {item.step}
                          </span>
                          <span className="flex-1">{item.title[lang]}</span>
                          <ChevronDown
                            size={17}
                            strokeWidth={1.65}
                            className={`shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
                              expanded ? 'rotate-180 text-[var(--accent-text)]' : ''
                            }`}
                          />
                        </button>
                        <div
                          id={`stage-${item.step}`}
                          aria-hidden={!expanded}
                          className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease-quint)] ${
                            expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                          }`}
                        >
                          <div className="overflow-hidden">
                            <p className={`pb-3 pl-10 text-[13.5px] leading-relaxed sm:text-sm ${soft}`}>
                              {item.summary[lang]}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-auto border-t border-[var(--border-subtle)] pt-3.5">
                  <button
                    className="group inline-flex items-center gap-1.5 text-left text-sm font-semibold text-[var(--accent-text)] transition hover:underline"
                    type="button"
                    onClick={() => openCase(flagship)}
                  >
                    {UI_COPY.readFullCaseStudy[lang]}
                    <Orb />
                  </button>
                </div>
              </div>
            </LiquidGlassCard>
          </Reveal>
        </div>

        <Reveal delay={0.14} className="mt-6">
          <Tags items={flagship.techStack} lang={lang} />
        </Reveal>

        {/* SECTION 3: HANDS-ON ENGINEERING PROJECTS */}
        <div className="mt-[clamp(4rem,7vw,7rem)]">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
              <div className="min-w-0 max-w-2xl">
                <SectionPill className="mb-3">{UI_COPY.sectionSecondaryPill[lang]}</SectionPill>
                <h2 className={heading}>{UI_COPY.sectionSecondaryHeading[lang]}</h2>
                <p className={`${prose} mt-2.5`}>{UI_COPY.sectionSecondarySub[lang]}</p>
              </div>
              <div className="w-full min-w-0 max-w-full sm:w-auto">
                <Segments
                  id="project-filter"
                  label={lang === 'vi' ? 'Lọc dự án' : 'Filter projects'}
                  value={projectFilter}
                  onChange={setProjectFilter}
                  items={[
                    { id: 'all', label: UI_COPY.projectFilterAll[lang] },
                    { id: 'iot', label: UI_COPY.projectFilterIot[lang] },
                    { id: 'dsp', label: UI_COPY.projectFilterDsp[lang] },
                    { id: 'ai', label: UI_COPY.projectFilterAi[lang] },
                  ]}
                />
              </div>
            </div>
          </Reveal>

          <div className="mt-6 grid gap-5 sm:mt-7 sm:gap-6 lg:grid-cols-12 lg:items-stretch">
            <AnimatePresence mode="popLayout" initial={false}>
              {secondaryProjects.map((project, idx) => {
                const spanClass =
                  secondaryProjects.length === 1
                    ? 'lg:col-span-12'
                    : secondaryProjects.length === 2
                      ? 'lg:col-span-6'
                      : project.id === 'healthy365'
                        ? 'lg:order-1 lg:col-span-7'
                        : project.id === 'maze-solver'
                          ? 'lg:order-2 lg:col-span-5'
                          : project.id === 'xeomptb'
                            ? 'lg:order-3 lg:col-span-5'
                            : 'lg:order-4 lg:col-span-7'

                return (
                  <motion.div
                    key={project.id}
                    initial={motionOff ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={motionOff ? undefined : { opacity: 0, y: -8 }}
                    transition={{
                      duration: 0.24,
                      delay: motionOff ? 0 : idx * 0.04,
                      ease: REVEAL_EASE,
                    }}
                    className={`flex min-w-0 flex-col ${spanClass}`}
                  >
                    <LiquidGlassCard
                      as="article"
                      data-project-id={project.id}
                      className="flex flex-1 flex-col rounded-[24px] sm:rounded-[26px] [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col"
                    >
                      <div className="flex flex-1 flex-col gap-4 p-4 sm:gap-5 sm:p-6">
                        {project.id === 'healthy365' ? (
                          <Healthy365MicroMonitor lang={lang} />
                        ) : project.id === 'maze-solver' ? (
                          <MazeSolverMicroGrid lang={lang} />
                        ) : project.id === 'bitline' ? (
                          <BitlineAudioDspMonitor lang={lang} />
                        ) : (
                          <XeOmFaceArMicroStudio lang={lang} />
                        )}

                        <div>
                          <p className={meta}>
                            {project.period[lang]} · {project.role[lang]}
                          </p>
                          <h3 className="mt-1.5 text-balance text-lg leading-snug font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
                            {project.title[lang]}
                          </h3>
                        </div>

                        <div className="space-y-3">
                          {project.highlights.map((text) => (
                            <p className={prose} key={text.en}>
                              {text[lang]}
                            </p>
                          ))}
                        </div>

                        <Tags items={project.techStack} lang={lang} />

                        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4 sm:gap-2.5 sm:pt-5">
                          <ProjectLinks project={project} lang={lang} />
                          <button
                            type="button"
                            onClick={() => openCase(project)}
                            className={`group ${secondaryPill} px-4 text-[13px] sm:px-5 sm:text-sm`}
                          >
                            {UI_COPY.openCaseStudyShort[lang]}
                            <Orb />
                          </button>
                        </div>
                      </div>
                    </LiquidGlassCard>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ==========================================================================
   4. INTERNSHIP SECTION — Dai Viet IoT Proof Panels + Glass-Framed 12-Col Bento
   ========================================================================== */
export function StudioInternship({
  lang,
  openGallery,
}: LanguageProps & { openGallery: OpenGallery }) {
  const { assembly, fieldFaults } = INTERNSHIP.proofBlocks

  return (
    <section id="internship" tabIndex={-1} className={chapter}>
      <div className={shell}>
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-5">
            <div className="min-w-0 max-w-3xl">
              <SectionPill beacon className="mb-3">
                {UI_COPY.sectionInternshipPill[lang]}
              </SectionPill>
              <h2 className={heading}>{UI_COPY.sectionInternshipHeading[lang]}</h2>
              <p className={`${prose} mt-2.5 max-w-[65ch]`}>
                {UI_COPY.sectionInternshipSub[lang]}
              </p>
            </div>
            <span className="btn-liquid-glass inline-flex max-w-full items-center rounded-2xl px-3.5 py-2 font-mono text-[11px] leading-snug font-medium text-[var(--ink-secondary)] sm:rounded-full sm:px-4 sm:text-xs">
              {INTERNSHIP.metadataPill[lang]}
            </span>
          </div>
        </Reveal>

        <div className="mt-7 grid gap-4 sm:mt-8 sm:gap-5 lg:grid-cols-12">
          <Reveal delay={0.05} className="min-w-0 lg:col-span-7">
            <LiquidGlassCard className="h-full rounded-[24px]">
              <div className="space-y-3.5 p-5 sm:p-7">
                <h3 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                  {assembly.title[lang]}
                </h3>
                {assembly.points.map((point) => (
                  <p className={prose} key={point.en}>
                    {point[lang]}
                  </p>
                ))}
              </div>
            </LiquidGlassCard>
          </Reveal>

          <Reveal delay={0.11} className="min-w-0 lg:col-span-5">
            <LiquidGlassCard className="h-full rounded-[24px]">
              <div className="space-y-3.5 p-5 sm:p-7">
                <h3 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                  {fieldFaults.title[lang]}
                </h3>
                <ul className="space-y-3">
                  {fieldFaults.cases.map((item) => (
                    <li
                      key={item.site.en}
                      className="flex gap-2.5 text-sm leading-relaxed sm:text-[15px]"
                    >
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                      <p className={soft}>
                        <strong className="font-semibold text-[var(--ink-primary)]">
                          {item.site[lang]}:
                        </strong>{' '}
                        {item.detail[lang]}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </LiquidGlassCard>
          </Reveal>
        </div>

        <Reveal delay={0.12}>
          <h3 className="mt-9 text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:mt-10 sm:text-xl">
            {UI_COPY.fieldGalleryTitle[lang]}
          </h3>
        </Reveal>

        {/* Gapless 12-Col Liquid-Glass-Framed Bento: Row 1 = 2x col-span-6, Row 2 = 4x col-span-3 */}
        <div className="mt-4 grid grid-flow-dense grid-cols-1 gap-4 sm:gap-5 md:grid-cols-12">
          {INTERNSHIP.gallery.map((item, index) => {
            const isTopRow = index < 2
            const isSchematic = Boolean(item.lightPaperBackdrop)
            return (
              <Reveal
                key={item.id}
                delay={index * 0.05}
                className={`min-w-0 ${isTopRow ? 'md:col-span-6' : 'md:col-span-3'}`}
              >
                <figure className="flex h-full flex-col">
                  <LiquidGlassCard className="rounded-[22px] p-2" interactive={false}>
                    <button
                      type="button"
                      onClick={() => openGallery(INTERNSHIP.gallery, index)}
                      aria-label={`${UI_COPY.inspectZoom[lang]}: ${item.shortLabel[lang]}`}
                      className="group relative block w-full overflow-hidden rounded-[15px] text-left"
                    >
                      <div
                        className={`relative w-full overflow-hidden ${
                          isTopRow ? 'aspect-[16/10]' : 'aspect-[4/3]'
                        } ${isSchematic ? 'schematic-paper p-2' : 'bg-[#09101b]'}`}
                      >
                        <div
                          className={`h-full w-full overflow-hidden ${
                            isSchematic ? 'rounded-lg' : ''
                          }`}
                        >
                          <HardwareImage
                            src={item.src}
                            fallbackSrc={item.fallbackSrc}
                            filename={item.filename}
                            alt={item.caption[lang]}
                            specTag={item.specTag}
                            lang={lang}
                            variant={item.category}
                            lightPaperBackdrop={isSchematic}
                            imgClassName={`${
                              isSchematic ? 'object-contain' : 'object-cover'
                            } transition-transform duration-500 ease-[var(--ease-quint)] group-hover:scale-[1.04]`}
                          />
                        </div>
                        <span className="photo-chip-glass absolute bottom-2.5 left-2.5 max-w-[calc(100%-3.75rem)] truncate rounded-full px-3 py-1 text-xs font-semibold">
                          {item.shortLabel[lang]}
                        </span>
                        <span
                          aria-hidden="true"
                          className="photo-chip-glass absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full transition group-hover:scale-105"
                        >
                          <Maximize2 size={14} strokeWidth={1.65} />
                        </span>
                      </div>
                    </button>
                  </LiquidGlassCard>
                  <figcaption className={`mt-2.5 px-1 text-xs leading-relaxed sm:text-sm ${soft}`}>
                    {item.caption[lang]}
                  </figcaption>
                </figure>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ==========================================================================
   5. SKILLS, EDUCATION & SMART CAREER OBJECTIVES
   ========================================================================== */
const skillIcons = {
  embedded: Cpu,
  industrial: Factory,
  'mobile-cloud': Layers,
  'ai-tools': Terminal,
}

export function StudioSkills({ lang }: LanguageProps) {
  const [filter, setFilter] = useState<string>('all')
  const motionOff = useMotionOff()

  return (
    <section id="skills" tabIndex={-1} className={chapter}>
      <div className={shell}>
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-5">
            <div className="min-w-0 max-w-lg xl:max-w-[500px]">
              <SectionPill className="mb-3">{UI_COPY.sectionSkillsPill[lang]}</SectionPill>
              <h2 className={heading}>{UI_COPY.sectionSkillsHeading[lang]}</h2>
              <p className={`${prose} mt-2.5`}>{UI_COPY.sectionSkillsSub[lang]}</p>
            </div>
            <div className="w-full min-w-0 max-w-full sm:w-auto">
              <Segments
                id="skills-filter"
                label={lang === 'vi' ? 'Lọc kỹ năng' : 'Filter skills'}
                value={filter}
                onChange={setFilter}
                items={[
                  { id: 'all', label: UI_COPY.galleryFilterAll[lang] },
                  ...SKILL_CATEGORIES.map((category) => ({
                    id: category.id,
                    label: category.title[lang],
                  })),
                ]}
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--ink-muted)]">{UI_COPY.skillsHonestyNote[lang]}</p>
        </Reveal>

        <div className="mt-5 grid gap-4 sm:mt-6 sm:gap-5 md:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {SKILL_CATEGORIES.filter((category) => filter === 'all' || filter === category.id).map(
              (category, idx) => {
                const Icon = skillIcons[category.id]
                return (
                  <motion.div
                    key={category.id}
                    initial={motionOff ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={motionOff ? undefined : { opacity: 0, y: -6 }}
                    transition={{
                      duration: 0.22,
                      delay: motionOff ? 0 : idx * 0.035,
                      ease: REVEAL_EASE,
                    }}
                    className={`min-w-0 ${filter === 'all' ? '' : 'md:col-span-2'}`}
                  >
                    <LiquidGlassCard className="h-full rounded-[24px]">
                      <div className="p-5 sm:p-7">
                        <h3 className="mb-3.5 flex items-center gap-3 text-base font-bold text-[var(--ink-primary)] sm:mb-4 sm:text-lg">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] sm:size-10">
                            <Icon size={17} strokeWidth={1.75} />
                          </span>
                          {category.title[lang]}
                        </h3>
                        <Tags
                          items={category.skills.map((skill) => ({
                            name: skill.label[lang],
                            isBasic: skill.isBasic,
                          }))}
                          lang={lang}
                        />
                      </div>
                    </LiquidGlassCard>
                  </motion.div>
                )
              },
            )}
          </AnimatePresence>
        </div>

        <div className="mt-6 grid gap-4 sm:mt-7 sm:gap-5 lg:grid-cols-2">
          <Reveal delay={0.05} className="min-w-0">
            <LiquidGlassCard className="h-full rounded-[24px]">
              <div className="space-y-3.5 p-5 sm:p-7">
                <h3 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                  {UI_COPY.educationCardHeading[lang]}
                </h3>
                <p className="text-base font-bold text-[var(--ink-primary)]">
                  {EDUCATION.university[lang]}
                </p>
                <p className={prose}>{EDUCATION.degreeLine[lang]}</p>
                <p className={`text-sm leading-relaxed ${soft}`}>
                  <strong className="font-semibold text-[var(--ink-primary)]">
                    {EDUCATION.thesis.label[lang]}:
                  </strong>{' '}
                  {EDUCATION.thesis.title[lang]}
                </p>
                <p className={`text-sm leading-relaxed ${soft}`}>
                  <strong className="font-semibold text-[var(--ink-primary)]">
                    {EDUCATION.languages.label[lang]}:
                  </strong>{' '}
                  {EDUCATION.languages.text[lang]}
                </p>
                <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5">
                  {EDUCATION.activities.map((activity) => (
                    <li key={activity.title.en} className={`text-sm ${soft}`}>
                      <span className={meta}>{activity.period[lang]}</span> ·{' '}
                      {activity.title[lang]}
                    </li>
                  ))}
                </ul>
              </div>
            </LiquidGlassCard>
          </Reveal>

          <Reveal delay={0.11} className="min-w-0">
            <LiquidGlassCard className="h-full rounded-[24px]">
              <div className="p-5 sm:p-7">
                <h3 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                  {UI_COPY.objectivesCardHeading[lang]}
                </h3>
                {Object.values(CAREER_OBJECTIVES).map((objective) => (
                  <div
                    key={objective.timeframe.en}
                    className="mt-4 border-t border-[var(--border-subtle)] pt-4"
                  >
                    <h4 className="text-base font-semibold text-[var(--ink-primary)]">
                      {objective.timeframe[lang]}
                    </h4>
                    <p className={`${prose} mt-2`}>{objective.body[lang]}</p>
                  </div>
                ))}
              </div>
            </LiquidGlassCard>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* ==========================================================================
   6. CLOSING CONTACT CONSOLE & DUAL BILINGUAL PDF CV CARDS
   ========================================================================== */
export function StudioContact(props: ContactProps) {
  const { lang, copied } = props
  const motionOff = useMotionOff()

  return (
    <section id="contact" tabIndex={-1} className={chapter}>
      <div className={shell}>
        <Reveal className="mb-5 flex justify-center sm:mb-6">
          <SectionPill beacon pulse>
            {UI_COPY.sectionContactPill[lang]}
          </SectionPill>
        </Reveal>

        <Reveal delay={0.05}>
          <LiquidGlassCard className="rounded-[28px] sm:rounded-[32px]" tilt={false}>
            <div className="grid items-center gap-7 p-4 sm:gap-9 sm:p-8 lg:grid-cols-12 lg:p-10 xl:p-12">
              <div className="min-w-0 lg:col-span-7">
                <span className="btn-liquid-glass inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                  <Beacon pulse />
                  <span className="truncate">{UI_COPY.contactAvailablePill[lang]}</span>
                </span>

                <h2 className="mt-4 max-w-[22ch] text-balance text-[clamp(1.45rem,2.9vw,2.45rem)] leading-[1.16] font-extrabold tracking-[-0.03em] text-[var(--ink-primary)]">
                  {UI_COPY.sectionContactHeading[lang]}
                </h2>

                <p className={`${prose} mt-3 max-w-[56ch] sm:mt-3.5`}>
                  {UI_COPY.sectionContactSub[lang]}
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:gap-3">
                  {(['email', 'phone'] as const).map((key) => {
                    const value = key === 'email' ? PROFILE.email : PROFILE.phone[lang]
                    const Icon = key === 'email' ? Mail : Phone
                    return (
                      <div key={key} className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
                        <button
                          type="button"
                          className="btn-liquid-glass inline-flex h-11 min-w-0 flex-1 items-center justify-start gap-2 rounded-full px-3.5 py-2 text-left text-sm font-semibold text-[var(--ink-primary)] transition hover:-translate-y-0.5 active:scale-[0.97] sm:flex-initial sm:gap-2.5 sm:px-4"
                          onClick={() => copyValue(props, key)}
                          aria-label={`${
                            (key === 'email' ? UI_COPY.copyEmail : UI_COPY.copyPhone)[lang]
                          }: ${value}`}
                        >
                          <Icon
                            size={15}
                            strokeWidth={1.7}
                            className="shrink-0 text-[var(--accent-text)]"
                          />
                          <span className="min-w-0 flex-1 truncate font-mono text-xs sm:flex-initial sm:text-[13px]">
                            {copied === key ? UI_COPY.copied[lang] : value}
                          </span>
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={copied === key ? 'checked' : 'copy'}
                              initial={motionOff ? false : { scale: 0.65, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={motionOff ? undefined : { scale: 0.65, opacity: 0 }}
                              transition={{ duration: 0.16 }}
                              className="inline-flex shrink-0"
                            >
                              {copied === key ? (
                                <Check
                                  size={15}
                                  strokeWidth={2.1}
                                  className="text-[var(--telemetry-emerald)]"
                                />
                              ) : (
                                <Copy
                                  size={14}
                                  strokeWidth={1.65}
                                  className="text-[var(--ink-muted)]"
                                />
                              )}
                            </motion.span>
                          </AnimatePresence>
                        </button>
                        <a
                          href={key === 'email' ? `mailto:${value}` : `tel:${PROFILE.phone.rawTel}`}
                          className={iconButton}
                          aria-label={
                            key === 'email'
                              ? lang === 'vi'
                                ? 'Gửi email'
                                : 'Send email'
                              : lang === 'vi'
                                ? 'Gọi điện'
                                : 'Call'
                          }
                        >
                          <ArrowUpRight size={16} strokeWidth={1.7} />
                        </a>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-5 sm:mt-6">
                  <SocialLinks lang={lang} variant="contact" />
                </div>
              </div>

              {/* Dual Tactile Liquid Glass Bilingual PDF CV Preview Cards */}
              <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:col-span-5">
                {(['vi', 'en'] as const).map((language) => (
                  <CvLink
                    key={language}
                    language={language}
                    lang={lang}
                    className="liquid-glass-recessed flex h-full min-w-0 flex-row items-center gap-3.5 rounded-[22px] p-3.5 transition duration-250 ease-[var(--ease-quint)] hover:-translate-y-1 hover:border-[var(--border-hover)] active:scale-[0.98] min-[420px]:flex-col min-[420px]:items-stretch min-[420px]:justify-between min-[420px]:gap-4 min-[420px]:rounded-[24px] min-[420px]:p-4"
                  >
                    {/* Crisp Miniature White PDF Paper Preview */}
                    <div
                      aria-hidden="true"
                      className="flex aspect-[0.76] w-[68px] shrink-0 flex-col rounded-lg bg-white p-2 text-[#0f172a] shadow-[0_12px_28px_-10px_rgba(15,23,42,0.38)] min-[420px]:mx-auto min-[420px]:w-full min-[420px]:max-w-[132px] min-[420px]:rounded-xl min-[420px]:p-3"
                    >
                      <span className="truncate text-center text-[5.5px] font-extrabold tracking-tight uppercase min-[420px]:text-[7px]">
                        {language === 'vi' ? 'NGUYỄN GIA BẢO' : 'NGUYEN GIA BAO'}
                      </span>
                      <span className="mt-0.5 truncate border-b border-slate-200 pb-0.5 text-center text-[4.5px] text-slate-500 min-[420px]:pb-1 min-[420px]:text-[5px]">
                        Embedded · IoT · giabaotech.id.vn
                      </span>
                      {[1, 2, 3].map((block) => (
                        <span key={block} className="mt-1 grid gap-0.5 min-[420px]:mt-1.5 min-[420px]:gap-1">
                          <span className="h-[2px] w-2/5 rounded-full bg-slate-800/70 min-[420px]:h-[2.5px]" />
                          <span className="h-[1.5px] w-full rounded-full bg-slate-300" />
                          <span className="h-[1.5px] w-5/6 rounded-full bg-slate-300" />
                          <span className="h-[1.5px] w-3/4 rounded-full bg-slate-200" />
                        </span>
                      ))}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2 min-[420px]:w-full min-[420px]:flex-initial">
                      <span className="inline-block max-w-full truncate rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-tight text-[var(--accent-text)] uppercase">
                        {PROFILE.cv[language].badge}
                      </span>
                      <div className="flex min-h-[2.25rem] items-center justify-between gap-2 min-[420px]:min-h-[2.5rem]">
                        <span className="text-[13px] leading-snug font-bold text-[var(--ink-primary)] sm:text-sm">
                          {PROFILE.cv[language].fullLabel}
                        </span>
                        <span className="btn-liquid-glass grid size-9 shrink-0 place-items-center rounded-full text-[var(--ink-primary)] transition group-hover:scale-105">
                          <ArrowDownToLine
                            size={15}
                            strokeWidth={1.85}
                            className="transition-transform duration-200 group-hover:translate-y-0.5"
                          />
                        </span>
                      </div>
                    </div>
                  </CvLink>
                ))}
              </div>
            </div>
          </LiquidGlassCard>
        </Reveal>
      </div>
    </section>
  )
}

export function StudioFooter({ lang }: LanguageProps) {
  const motionOff = useMotionOff()

  const toggleMotion = () => {
    if (document.documentElement.getAttribute('data-motion') === 'off') {
      document.documentElement.removeAttribute('data-motion')
    } else {
      document.documentElement.setAttribute('data-motion', 'off')
    }
  }

  return (
    <footer className="border-t border-[var(--border-subtle)]">
      <div
        className={`${shell} flex flex-wrap items-center justify-between gap-3 py-6 text-xs sm:text-sm ${soft}`}
      >
        <p className="font-mono tabular-nums">
          {new Date().getFullYear()} · {PROFILE.name[lang]} · {PROFILE.location[lang]} ·{' '}
          {PROFILE.domain}
        </p>

        <div className="flex w-full flex-wrap items-center justify-between gap-2.5 sm:w-auto sm:justify-end">
          <button
            type="button"
            aria-pressed={!motionOff}
            onClick={toggleMotion}
            className="btn-liquid-glass inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95] sm:text-sm"
          >
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full transition-colors ${
                motionOff
                  ? 'bg-[var(--ink-muted)]/45'
                  : 'bg-[var(--telemetry-emerald)] shadow-[0_0_8px_var(--telemetry-emerald)]'
              }`}
            />
            {lang === 'vi'
              ? motionOff
                ? 'Chuyển động: Tắt'
                : 'Chuyển động: Bật'
              : motionOff
                ? 'Motion: Off'
                : 'Motion: On'}
          </button>

          <a
            href="#profile"
            onClick={(e) => smoothScrollToSection(e, 'profile')}
            className={secondaryPill}
          >
            {UI_COPY.backToTop[lang]}
            <ArrowUp size={15} strokeWidth={1.7} />
          </a>
        </div>
      </div>
    </footer>
  )
}
