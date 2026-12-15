import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Factory,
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
import { Healthy365MicroMonitor, MazeSolverMicroGrid, ShcarePcgMonitor } from './HardwareTelemetry'
import LiquidGlassCard from './LiquidGlassCard'
import {
  Beacon,
  CvLink,
  Orb,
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

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.55, delay: reduced ? 0 : delay, ease: REVEAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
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

function SocialLinks({ lang, live = false }: LanguageProps & { live?: boolean }) {
  const links = [
    { title: 'GitHub', href: PROFILE.github, Icon: GitHubIcon, external: true },
    { title: 'LinkedIn', href: PROFILE.linkedin, Icon: LinkedInIcon, external: true },
    live
      ? {
          title: lang === 'vi' ? 'Web Shcare' : 'Shcare Live',
          href: PROFILE.shcareLive,
          Icon: ArrowUpRight,
          external: true,
        }
      : { title: PROFILE.phone[lang], href: `tel:${PROFILE.phone.rawTel}`, Icon: Phone, external: false },
  ]
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-1">
      {links.map(({ title, href, Icon, external: opens }) => (
        <a
          key={href}
          href={href}
          {...(opens ? external : {})}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-text)]"
        >
          <Icon className="size-4" strokeWidth={1.6} />
          {title}
        </a>
      ))}
    </div>
  )
}

/* ==========================================================================
   1. HERO SECTION — Full-Width 1440px Asymmetric 7/5 Commanding Split
   ========================================================================== */
export function StudioHero(props: ContactProps) {
  const { lang, copied } = props
  const reduced = useReducedMotion()
  const avatar = PROFILE.avatar

  return (
    <section
      id="profile"
      tabIndex={-1}
      className={`${shell} flex min-h-[calc(100dvh-20px)] flex-col justify-center pt-28 pb-14 lg:pt-32 lg:pb-16`}
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 xl:gap-14">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: REVEAL_EASE }}
          className="min-w-0 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] sm:text-sm">
              <Beacon pulse />
              {PROFILE.statusGoal[lang]}
            </span>
            <span className={meta}>{PROFILE.coordinates[lang]}</span>
          </div>

          <h1 className="mt-6 text-balance text-[clamp(3rem,5vw,4.75rem)] leading-[1.06] font-bold tracking-[-0.035em] text-[var(--ink-primary)]">
            {PROFILE.name[lang]}
          </h1>

          <p className="mt-4 text-pretty text-lg font-semibold text-[var(--accent-text)] sm:text-2xl">
            {PROFILE.roleSubtitle[lang]}
          </p>

          <p className={`${prose} mt-5 max-w-[62ch]`}>{PROFILE.shortIntro[lang]}</p>

          <div className="mt-8 flex flex-wrap items-start gap-3">
            <CvLink key={lang} language={lang} lang={lang} className={primaryPill}>
              {PROFILE.cv[lang].heroLabel}
              <Orb download />
            </CvLink>
            <a href="#projects" className={`group ${secondaryPill}`}>
              {UI_COPY.exploreShcare[lang]}
              <Orb />
            </a>
            <button
              type="button"
              className={secondaryPill}
              onClick={() => copyValue(props, 'email')}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={copied === 'email' ? 'checked' : 'copy'}
                  initial={reduced ? false : { scale: 0.65, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduced ? undefined : { scale: 0.65, opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex"
                >
                  {copied === 'email' ? (
                    <Check size={16} strokeWidth={2} className="text-[var(--telemetry-emerald)]" />
                  ) : (
                    <Copy size={16} strokeWidth={1.6} />
                  )}
                </motion.span>
              </AnimatePresence>
              {(copied === 'email' ? UI_COPY.copied : UI_COPY.copyEmail)[lang]}
            </button>
          </div>

          <div className="mt-5">
            <SocialLinks lang={lang} />
          </div>
        </motion.div>

        {/* Right — Large High-Impact Portrait Showcase */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: reduced ? 0 : 0.08, ease: REVEAL_EASE }}
          className="mx-auto w-full max-w-[480px] lg:col-span-5 lg:max-w-none"
        >
          <figure className="relative aspect-[4/4.5] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl">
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#090b0e]/85 via-[#090b0e]/25 to-transparent"
            />
            {/* Frosted Glass Surface #2: Floating Telemetry Pill directly on Portrait */}
            <figcaption className="photo-chip-glass absolute inset-x-3 bottom-3 rounded-xl p-3.5 sm:inset-x-4 sm:bottom-4 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-medium tracking-wider text-slate-300 uppercase tabular-nums">
                    IUH · IoT &amp; AI · 2027
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {avatar.thesisStatus[lang]}
                  </p>
                </div>
                <a
                  href={PROFILE.shcareLive}
                  {...external}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/18 bg-white/10 px-3.5 py-1.5 font-mono text-xs font-semibold text-white transition hover:border-white/35 hover:bg-white/16 active:scale-[0.97]"
                >
                  <Beacon />
                  shcare.web.app
                  <ArrowUpRight size={14} strokeWidth={1.7} />
                </a>
              </div>
            </figcaption>
          </figure>
        </motion.div>
      </div>

      {/* Verified Real Stats Row — Full Width 1440px */}
      <div className="mt-10 grid gap-4 sm:grid-cols-3 lg:mt-14">
        {PROFILE.heroMetrics.map((metric, idx) => (
          <Reveal key={metric.value.en} delay={idx * 0.06}>
            <LiquidGlassCard className="h-full rounded-2xl">
              <div className="px-5 py-4 sm:px-6 sm:py-5">
                <p className="font-mono text-lg font-bold tracking-tight text-[var(--ink-primary)] tabular-nums sm:text-xl">
                  {metric.value[lang]}
                </p>
                <p className={`mt-1.5 text-sm ${soft}`}>{metric.label[lang]}</p>
              </div>
            </LiquidGlassCard>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ==========================================================================
   2. PROJECTS SECTION — Full-Width 1440px Shcare Flagship + 2 Secondary Projects
   ========================================================================== */
function ProjectLinks({ project, lang }: { project: ProjectItem; lang: Lang }) {
  return (
    <>
      {project.links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          {...external}
          className={`group ${secondaryPill}`}
        >
          {link.kind === 'demo' ? <Beacon /> : <GitHubIcon className="size-4" />}
          {link.label[lang]}
          <ArrowUpRight
            size={15}
            strokeWidth={1.7}
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </a>
      ))}
    </>
  )
}

export function StudioProjects({
  lang,
  openGallery,
  openCase,
}: LanguageProps & { openGallery: OpenGallery; openCase: (project: ProjectItem) => void }) {
  const [photo, setPhoto] = useState<string>('shcare-prototype')
  const [stage, setStage] = useState<string | null>('01')
  const reduced = useReducedMotion()

  const flagship = PROJECTS[0]
  const gallery = flagship.gallery ?? []
  const photoIndex = Math.max(
    gallery.findIndex((item) => item.id === photo),
    0,
  )
  const media = gallery[photoIndex]

  return (
    <section id="projects" tabIndex={-1} className={chapter}>
      <div className={shell}>
        {/* Shcare Flagship Header */}
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h2 className={heading}>{flagship.title[lang]}</h2>
              {flagship.badge && (
                <p className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-1 text-xs font-semibold text-[var(--ink-secondary)] sm:text-sm">
                  {flagship.badge[lang]}
                </p>
              )}
              {flagship.overview && (
                <p className={`${prose} mt-4 max-w-[66ch]`}>{flagship.overview[lang]}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <ProjectLinks project={flagship} lang={lang} />
            </div>
          </div>
        </Reveal>

        {/* Full-Width 1440px 7/5 Shcare Showcase */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12 xl:gap-10">
          {/* Left 7 Cols — Large Crisp Real Hardware Photo Viewer */}
          <Reveal delay={0.05} className="min-w-0 lg:col-span-7">
            <Segments
              id="hardware-views"
              label={lang === 'vi' ? 'Góc nhìn phần cứng' : 'Hardware views'}
              items={gallery.map((item) => ({ id: item.id, label: item.shortLabel[lang] }))}
              value={photo}
              onChange={setPhoto}
            />

            <figure className="mt-4">
              <button
                type="button"
                onClick={() => openGallery(gallery, photoIndex)}
                aria-label={`${UI_COPY.inspectZoom[lang]}: ${media.shortLabel[lang]}`}
                className="group flex w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-left transition duration-300 hover:border-[var(--border-hover)]"
              >
                <div
                  className={`relative min-h-[340px] w-full overflow-hidden sm:min-h-[430px] lg:min-h-[490px] ${
                    media.lightPaperBackdrop ? 'bg-[#f8fafc]' : 'bg-[#0b0e14]'
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={media.id}
                      initial={reduced ? false : { opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.34, ease: REVEAL_EASE }}
                      className={`absolute inset-0 ${media.lightPaperBackdrop ? 'p-1' : 'p-2 sm:p-3'}`}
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
                        imgClassName="object-contain transition-transform duration-500 ease-[var(--ease-quint)] group-hover:scale-[1.03]"
                        eager
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Unobstructed Slim Spec & Zoom Bar below the Hardware Image */}
                <div className="flex w-full items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
                  <span className="truncate font-mono text-xs font-medium tracking-wide text-[var(--ink-muted)] tabular-nums">
                    {media.specTag ?? media.shortLabel[lang]}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--btn-secondary-border)] bg-[var(--btn-secondary-bg)] px-3 py-1 text-xs font-semibold text-[var(--ink-primary)] transition group-hover:border-[var(--btn-secondary-border-hover)] group-hover:bg-[var(--btn-secondary-hover)]">
                    <Maximize2 size={13} strokeWidth={1.7} />
                    {UI_COPY.inspectZoom[lang]}
                  </span>
                </div>
              </button>

              <figcaption
                aria-live="polite"
                className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2 text-sm text-[var(--ink-secondary)]"
              >
                <span>{media.caption[lang]}</span>
                <span className={meta}>
                  {photoIndex + 1} / {gallery.length}
                </span>
              </figcaption>
            </figure>
          </Reveal>

          {/* Right 5 Cols — Live 60fps Waveform Console + 4-Stage Architecture */}
          <Reveal delay={0.11} className="min-w-0 space-y-5 lg:col-span-5">
            <ShcarePcgMonitor lang={lang} />

            <LiquidGlassCard className="rounded-2xl">
              <div className="p-5 sm:p-6">
                <h3 className="mb-3.5 text-base font-bold tracking-tight text-[var(--ink-primary)] sm:text-lg">
                  {UI_COPY.caseStudyArchitecture[lang]}
                </h3>
                {flagship.architectureStages?.map((item) => {
                  const expanded = stage === item.step
                  return (
                    <div key={item.step} className="border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`stage-${item.step}`}
                        onClick={() => setStage(expanded ? null : item.step)}
                        className="flex min-h-12 w-full items-center gap-3 py-2.5 text-left text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-text)]"
                      >
                        <span className="font-mono text-xs font-semibold text-[var(--accent-text)] tabular-nums">
                          {item.step}
                        </span>
                        <span className="flex-1">{item.title[lang]}</span>
                        <ChevronDown
                          size={17}
                          strokeWidth={1.6}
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
                          <p className={`pb-3.5 pl-7 text-sm leading-relaxed ${soft}`}>
                            {item.summary[lang]}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </LiquidGlassCard>

            <button
              className={`group ${secondaryPill} w-full justify-between text-left sm:w-auto`}
              type="button"
              onClick={() => openCase(flagship)}
            >
              {UI_COPY.readFullCaseStudy[lang]}
              <Orb />
            </button>
          </Reveal>
        </div>

        <Reveal delay={0.14} className="mt-7">
          <Tags items={flagship.techStack} lang={lang} />
        </Reveal>

        {/* Secondary Projects — Full-Width 7 + 5 Alignment with Bottom-Pinned Actions */}
        <div className="mt-[clamp(4.5rem,8vw,7rem)]">
          <Reveal>
            <h2 className={heading}>{UI_COPY.sectionSecondaryHeading[lang]}</h2>
          </Reveal>

          <div className="mt-7 grid gap-6 lg:grid-cols-12">
            {PROJECTS.slice(1).map((project, idx) => (
              <Reveal
                key={project.id}
                delay={idx * 0.07}
                className={`min-w-0 ${project.id === 'healthy365' ? 'lg:col-span-7' : 'lg:col-span-5'}`}
              >
                <LiquidGlassCard as="article" className="h-full rounded-2xl">
                  <div className="flex h-full flex-col gap-5 p-5 sm:p-6">
                    {project.id === 'healthy365' ? (
                      <Healthy365MicroMonitor lang={lang} />
                    ) : (
                      <MazeSolverMicroGrid lang={lang} />
                    )}

                    <div>
                      <p className={meta}>{project.period[lang]}</p>
                      <h3 className="mt-2 text-balance text-xl leading-snug font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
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

                    <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-5">
                      <ProjectLinks project={project} lang={lang} />
                      <button
                        type="button"
                        onClick={() => openCase(project)}
                        className={`group ${secondaryPill}`}
                      >
                        {UI_COPY.openCaseStudyShort[lang]}
                        <Orb />
                      </button>
                    </div>
                  </div>
                </LiquidGlassCard>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ==========================================================================
   3. INTERNSHIP SECTION — Gapless Full-Width 12-Col Bento (2 Big + 4 Balanced)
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
          <h2 className={`${heading} max-w-4xl`}>{UI_COPY.sectionInternshipHeading[lang]}</h2>
          <p className="mt-4 inline-flex items-center rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-4 py-1.5 text-sm font-medium text-[var(--ink-secondary)]">
            {INTERNSHIP.metadataPill[lang]}
          </p>
        </Reveal>

        <div className="mt-8 grid gap-5 lg:grid-cols-12">
          <Reveal delay={0.05} className="lg:col-span-7">
            <LiquidGlassCard className="h-full rounded-2xl">
              <div className="space-y-3.5 p-6 sm:p-7">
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

          <Reveal delay={0.11} className="lg:col-span-5">
            <LiquidGlassCard className="h-full rounded-2xl">
              <div className="space-y-3.5 p-6 sm:p-7">
                <h3 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
                  {fieldFaults.title[lang]}
                </h3>
                {fieldFaults.cases.map((item) => (
                  <p className={prose} key={item.site.en}>
                    <strong className="font-semibold text-[var(--ink-primary)]">
                      {item.site[lang]}:
                    </strong>{' '}
                    {item.detail[lang]}
                  </p>
                ))}
              </div>
            </LiquidGlassCard>
          </Reveal>
        </div>

        <Reveal delay={0.12}>
          <h3 className="mt-12 text-xl font-bold tracking-tight text-[var(--ink-primary)]">
            {UI_COPY.fieldGalleryTitle[lang]}
          </h3>
        </Reveal>

        {/* Gapless 12-Col Bento: Row 1 = 2x col-span-6 (16/10), Row 2 = 4x col-span-3 (4/3) */}
        <div className="mt-5 grid grid-flow-dense grid-cols-1 gap-5 md:grid-cols-12">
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
                  <button
                    type="button"
                    onClick={() => openGallery(INTERNSHIP.gallery, index)}
                    aria-label={`${UI_COPY.inspectZoom[lang]}: ${item.shortLabel[lang]}`}
                    className="group relative block w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left transition duration-300 hover:border-[var(--border-hover)]"
                  >
                    <div
                      className={`relative w-full overflow-hidden ${
                        isTopRow ? 'aspect-[16/10]' : 'aspect-[4/3]'
                      } ${isSchematic ? 'bg-[#f8fafc] p-2' : 'bg-[#0b0e14]'}`}
                    >
                      <div className={`h-full w-full overflow-hidden ${isSchematic ? 'rounded-lg' : ''}`}>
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
                      {/* Floating Frosted Caption/Zoom Pill directly over Photo */}
                      <span className="photo-chip-glass absolute bottom-2.5 left-2.5 max-w-[calc(100%-3.75rem)] truncate rounded-full px-2.5 py-1 text-xs font-medium">
                        {item.shortLabel[lang]}
                      </span>
                      <span
                        aria-hidden="true"
                        className="photo-chip-glass absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full transition group-hover:scale-105"
                      >
                        <Maximize2 size={14} strokeWidth={1.6} />
                      </span>
                    </div>
                  </button>
                  <figcaption className={`mt-2.5 text-sm leading-relaxed ${soft}`}>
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
   4. SKILLS, EDUCATION & CAREER OBJECTIVES
   ========================================================================== */
const skillIcons = {
  embedded: Cpu,
  industrial: Factory,
  'mobile-cloud': Layers,
  'ai-tools': Terminal,
}

export function StudioSkills({ lang }: LanguageProps) {
  const [filter, setFilter] = useState<string>('all')

  return (
    <section id="skills" tabIndex={-1} className={chapter}>
      <div className={shell}>
        <Reveal>
          <h2 className={heading}>{UI_COPY.sectionSkillsHeading[lang]}</h2>
          <div className="mt-6">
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
        </Reveal>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {SKILL_CATEGORIES.filter((category) => filter === 'all' || filter === category.id).map(
            (category, idx) => {
              const Icon = skillIcons[category.id]
              return (
                <Reveal
                  key={category.id}
                  delay={idx * 0.05}
                  className={filter === 'all' ? '' : 'md:col-span-2'}
                >
                  <LiquidGlassCard className="h-full rounded-2xl">
                    <div className="p-6 sm:p-7">
                      <h3 className="mb-4 flex items-center gap-2.5 text-lg font-bold text-[var(--ink-primary)]">
                        <span className="grid size-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                          <Icon size={18} strokeWidth={1.7} />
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
                </Reveal>
              )
            },
          )}
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <Reveal delay={0.05}>
            <LiquidGlassCard className="h-full rounded-2xl">
              <div className="space-y-3.5 p-6 sm:p-7">
                <h3 className="text-xl font-bold text-[var(--ink-primary)]">
                  {UI_COPY.educationCardHeading[lang]}
                </h3>
                <p className="text-base font-semibold text-[var(--ink-primary)]">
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

          <Reveal delay={0.11}>
            <LiquidGlassCard className="h-full rounded-2xl">
              <div className="p-6 sm:p-7">
                <h3 className="text-xl font-bold text-[var(--ink-primary)]">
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
   5. CONTACT & HARVARD CV CONSOLE
   ========================================================================== */
export function StudioContact(props: ContactProps) {
  const { lang, copied } = props
  const reduced = useReducedMotion()

  return (
    <section id="contact" tabIndex={-1} className={chapter}>
      <div className={shell}>
        <Reveal>
          <LiquidGlassCard className="rounded-2xl">
            <div className="grid gap-10 p-5 sm:p-8 lg:grid-cols-12 lg:p-10 xl:p-12">
              <div className="min-w-0 lg:col-span-7">
                <h2 className="max-w-[26ch] text-balance text-[clamp(1.45rem,2.5vw,2.35rem)] leading-[1.2] font-bold tracking-[-0.025em] text-[var(--ink-primary)]">
                  {UI_COPY.sectionContactHeading[lang]}
                </h2>
                <div className="mt-7 grid gap-3">
                  {(['email', 'phone'] as const).map((key) => {
                    const value = key === 'email' ? PROFILE.email : PROFILE.phone[lang]
                    const Icon = key === 'email' ? Mail : Phone
                    return (
                      <div key={key} className="flex min-w-0 items-center gap-2.5">
                        <button
                          type="button"
                          className={`${secondaryPill} min-w-0 justify-start px-3.5 text-left sm:px-5`}
                          onClick={() => copyValue(props, key)}
                          aria-label={`${(key === 'email' ? UI_COPY.copyEmail : UI_COPY.copyPhone)[lang]}: ${value}`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={copied === key ? 'checked' : 'copy'}
                              initial={reduced ? false : { scale: 0.65, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={reduced ? undefined : { scale: 0.65, opacity: 0 }}
                              transition={{ duration: 0.16 }}
                              className="inline-flex shrink-0"
                            >
                              {copied === key ? (
                                <Check
                                  size={16}
                                  strokeWidth={2}
                                  className="text-[var(--telemetry-emerald)]"
                                />
                              ) : (
                                <Copy size={16} strokeWidth={1.6} />
                              )}
                            </motion.span>
                          </AnimatePresence>
                          <span className="min-w-0 font-mono text-[10.5px] sm:text-sm [overflow-wrap:anywhere]">
                            {copied === key ? UI_COPY.copied[lang] : value}
                          </span>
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
                          <Icon size={18} strokeWidth={1.6} />
                        </a>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-6">
                  <SocialLinks lang={lang} live />
                </div>
              </div>

              <div className="grid min-w-0 grid-cols-2 items-stretch gap-3 sm:gap-4 lg:col-span-5">
                {(['vi', 'en'] as const).map((language) => (
                  <CvLink
                    key={language}
                    language={language}
                    lang={lang}
                    className="flex h-full min-w-0 flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--btn-secondary-border)] bg-[var(--btn-secondary-bg)] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--btn-secondary-border-hover)] hover:bg-[var(--btn-secondary-hover)] active:scale-[0.98] sm:p-5"
                  >
                    <span
                      aria-hidden="true"
                      className="mx-auto flex aspect-[0.78] w-full max-w-24 flex-col gap-1 rounded-md border border-slate-300/80 bg-[#f8fafc] p-2.5 text-[#0f172a] shadow-xs"
                    >
                      <span className="mx-auto mb-1 block h-1 w-1/2 rounded bg-current" />
                      {[1, 2, 3].map((i) => (
                        <span key={i} className="mt-1 grid gap-1">
                          <span className="h-[2px] w-2/5 bg-current/60" />
                          <span className="h-px w-full bg-current/30" />
                          <span className="h-px w-4/5 bg-current/30" />
                        </span>
                      ))}
                    </span>
                    <div className="w-full space-y-1">
                      <span className="block font-mono text-[10px] font-semibold tracking-tight whitespace-nowrap text-[var(--ink-muted)] sm:text-[11px]">
                        {PROFILE.cv[language].badge}
                      </span>
                      <span className="flex w-full items-center justify-between gap-1 text-sm font-semibold text-[var(--ink-primary)]">
                        <span>{PROFILE.cv[language].fullLabel}</span>
                        <Orb download />
                      </span>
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
  return (
    <footer className="border-t border-[var(--border-subtle)]">
      <div
        className={`${shell} flex flex-wrap items-center justify-between gap-3 py-6 text-sm ${soft}`}
      >
        <p>
          © {new Date().getFullYear()} {PROFILE.name[lang]} · {PROFILE.location[lang]}
        </p>
        <a href="#profile" className={secondaryPill}>
          {UI_COPY.backToTop[lang]}
          <ArrowUp size={15} strokeWidth={1.7} />
        </a>
      </div>
    </footer>
  )
}
