import { useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDownToLine, ExternalLink, Maximize2, X } from 'lucide-react'
import { UI_COPY, type GalleryItem, type Lang, type ProjectItem } from '@/data/portfolioData'
import useDialogFocus from '@/hooks/useDialogFocus'
import { GitHubIcon } from './BrandIcons'
import HardwareImage from './HardwareImage'
import { isMotionDisabled } from './LiquidDropletTrack'

interface CaseStudyModalProps {
  project: ProjectItem | null
  lang: Lang
  onClose: () => void
  onOpenLightbox: (items: GalleryItem[], index: number) => void
}

export default function CaseStudyModal({
  project,
  lang,
  onClose,
  onOpenLightbox,
}: CaseStudyModalProps) {
  const dialog = useRef<HTMLDivElement>(null)
  const motionOff = isMotionDisabled()
  useDialogFocus(dialog, Boolean(project), onClose)

  const modalDiagrams = project?.caseStudy.modalDiagrams
  const isUiGallery = Boolean(
    modalDiagrams &&
      modalDiagrams.length > 0 &&
      modalDiagrams.every((d) => !d.lightPaperBackdrop && d.category !== 'schematic'),
  )

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          ref={dialog}
          tabIndex={-1}
          data-testid="case-study-modal"
          initial={motionOff ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: motionOff ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#060a11]/86 p-3 sm:bg-[#060a11]/78 sm:p-6 md:backdrop-blur-2xl"
          role="dialog"
          aria-modal="true"
          aria-label={project.title[lang]}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            initial={motionOff ? false : { opacity: 0, y: 20, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionOff ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 350, damping: 30, mass: 0.92 }}
            className="liquid-glass-elevated relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] sm:max-h-[88vh] sm:rounded-[28px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-55"
              style={{ background: 'var(--glass-top-gleam)' }}
            />

            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5 sm:gap-4 sm:px-7 sm:py-5">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold text-[var(--accent-text)] tabular-nums sm:text-xs">
                  {project.period[lang]} · {project.role[lang]}
                </p>
                <h3 className="mt-1 text-base font-bold tracking-tight text-[var(--ink-primary)] sm:mt-1.5 sm:text-xl">
                  {project.title[lang]}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                data-dialog-close
                className="btn-liquid-glass inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.94] sm:size-10"
                aria-label={UI_COPY.closeModal[lang]}
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="space-y-5 overflow-x-hidden overflow-y-auto px-4 py-4 sm:space-y-6 sm:px-7 sm:py-6">
              <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                <div className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
                  <h4 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {UI_COPY.caseStudyProblem[lang]}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {project.caseStudy.problem[lang]}
                  </p>
                </div>
                <div className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
                  <h4 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {UI_COPY.caseStudyArchitecture[lang]}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {project.caseStudy.architecture[lang]}
                  </p>
                </div>
              </div>

              {modalDiagrams && modalDiagrams.length > 0 && (
                <div>
                  <h4 className="mb-3 text-sm font-semibold text-[var(--ink-primary)]">
                    {isUiGallery
                      ? lang === 'vi'
                        ? 'Giao diện & Màn hình thực tế'
                        : 'Live Application Screenshots'
                      : UI_COPY.caseStudyDrawings[lang]}
                  </h4>
                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                    {modalDiagrams.map((diagram, idx) => {
                      const isPaper = Boolean(diagram.lightPaperBackdrop)
                      return (
                        <button
                          key={diagram.id}
                          type="button"
                          onClick={() => onOpenLightbox(modalDiagrams, idx)}
                          className="liquid-glass-recessed group cursor-pointer overflow-hidden rounded-2xl p-2 text-left transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:border-[var(--border-hover)] active:translate-y-0 active:scale-[0.985]"
                        >
                          <div
                            className={
                              isPaper
                                ? 'schematic-paper relative aspect-[16/10] overflow-hidden rounded-xl p-2'
                                : 'relative aspect-[16/10] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#070d18]'
                            }
                          >
                            <HardwareImage
                              src={diagram.src}
                              fallbackSrc={diagram.fallbackSrc}
                              filename={diagram.filename}
                              alt={diagram.caption[lang]}
                              lang={lang}
                              specTag={diagram.specTag}
                              variant={diagram.category ?? (isPaper ? 'schematic' : 'ui')}
                              lightPaperBackdrop={isPaper}
                              imgClassName={
                                isPaper
                                  ? 'object-contain'
                                  : 'object-cover object-top transition-transform duration-500 ease-[var(--ease-quint)] group-hover:scale-[1.03]'
                              }
                            />
                            <span className="photo-chip-glass absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full transition duration-250 ease-[var(--ease-liquid)] group-hover:-translate-y-0.5 group-hover:scale-105">
                              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </span>
                          </div>
                          <p className="px-2 pt-2.5 pb-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors group-hover:text-[var(--ink-primary)]">
                            {diagram.shortLabel[lang]}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {UI_COPY.caseStudyBuilt[lang]}
                </h4>
                <ul className="mt-2.5 space-y-2.5 sm:mt-3">
                  {project.caseStudy.whatIBuilt.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex gap-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
                <h4 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {UI_COPY.caseStudyLearnings[lang]}
                </h4>
                <ul className="mt-2.5 space-y-2">
                  {project.caseStudy.honestLearnings.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex gap-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] px-4 py-3.5 sm:gap-3 sm:px-7 sm:py-4">
              <div className="flex flex-wrap items-center gap-2">
                {project.links.map((link) => {
                  const kind = link.kind as string
                  return (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-liquid-glass inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.96] sm:min-h-10 sm:px-4 sm:text-sm"
                    >
                      {kind === 'release' ? (
                        <ArrowDownToLine className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                      ) : kind === 'demo' ? (
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                      ) : (
                        <GitHubIcon className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {link.label[lang]}
                    </a>
                  )
                })}
              </div>
              <span className="hidden font-mono text-xs text-[var(--ink-muted)] sm:inline">
                <kbd className="rounded border border-[var(--border-default)] px-1.5 py-0.5">
                  Esc
                </kbd>{' '}
                {UI_COPY.closeModal[lang]}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
