import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { UI_COPY, type GalleryItem, type Lang } from '@/data/portfolioData'
import useDialogFocus from '@/hooks/useDialogFocus'
import HardwareImage from './HardwareImage'
import { isMotionDisabled } from './LiquidDropletTrack'

interface ImageLightboxProps {
  items: GalleryItem[]
  activeIndex: number | null
  lang: Lang
  onClose: () => void
  onSelect: (index: number) => void
}

const ZOOM_LEVELS = [1, 1.75, 2.5] as const

// Pure GPU-composited directional glide (zero filter:blur() FBO allocations)
const SLIDE_VARIANTS = {
  enter: (dir: 1 | -1) => ({
    opacity: 0,
    x: dir * 68,
    scale: 0.96,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: 1 | -1) => ({
    opacity: 0,
    x: -dir * 64,
    scale: 0.955,
  }),
}

export default function ImageLightbox({
  items,
  activeIndex,
  lang,
  onClose,
  onSelect,
}: ImageLightboxProps) {
  const [zoomIdx, setZoomIdx] = useState(0)
  const [navDir, setNavDir] = useState<1 | -1>(1)
  const [slideSeq, setSlideSeq] = useState(0)

  const isOpen = activeIndex !== null && items.length > 0 && activeIndex < items.length
  const current = isOpen ? items[activeIndex] : null
  const zoom = ZOOM_LEVELS[zoomIdx]
  const motionOff = isMotionDisabled()
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocus(dialog, isOpen, onClose)

  useEffect(() => {
    setZoomIdx(0)
  }, [activeIndex])

  const goPrev = useCallback(() => {
    if (activeIndex === null) return
    setNavDir(-1)
    setSlideSeq((s) => s + 1)
    onSelect((activeIndex - 1 + items.length) % items.length)
  }, [activeIndex, items.length, onSelect])

  const goNext = useCallback(() => {
    if (activeIndex === null) return
    setNavDir(1)
    setSlideSeq((s) => s + 1)
    onSelect((activeIndex + 1) % items.length)
  }, [activeIndex, items.length, onSelect])

  const selectIndex = useCallback(
    (index: number) => {
      if (activeIndex !== null && index !== activeIndex) {
        setNavDir(index > activeIndex ? 1 : -1)
        setSlideSeq((s) => s + 1)
      }
      onSelect(index)
    },
    [activeIndex, onSelect],
  )

  const zoomIn = useCallback(() => {
    setZoomIdx((prev) => Math.min(prev + 1, ZOOM_LEVELS.length - 1))
  }, [])

  const zoomOut = useCallback(() => {
    setZoomIdx((prev) => Math.max(prev - 1, 0))
  }, [])

  const cycleZoom = useCallback(() => {
    setZoomIdx((prev) => (prev + 1) % ZOOM_LEVELS.length)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      } else if (event.key === '+' || event.key === '=') {
        zoomIn()
      } else if (event.key === '-') {
        zoomOut()
      } else if (event.key === '0') {
        setZoomIdx(0)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, goPrev, goNext, zoomIn, zoomOut])

  const controlOrbClass =
    'photo-chip-glass inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:brightness-125 active:translate-y-0 active:scale-[0.93] disabled:pointer-events-none disabled:opacity-35 sm:size-10'

  return (
    <AnimatePresence>
      {isOpen && current && activeIndex !== null && (
        <motion.div
          ref={dialog}
          tabIndex={-1}
          data-testid="photo-lightbox"
          initial={motionOff ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: motionOff ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#060a11]/92 sm:bg-[#060a11]/86 md:backdrop-blur-2xl"
          role="dialog"
          aria-modal="true"
          aria-label={current.caption[lang]}
        >
          {/* Top Frosted Optical Liquid Glass Toolbar */}
          <div className="relative flex items-center justify-between gap-2 border-b border-white/12 bg-[#0b1220]/82 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 md:backdrop-blur-xl">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-45 sm:inset-x-10"
              style={{ background: 'var(--glass-top-gleam)' }}
            />
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <span className="shrink-0 rounded-full border border-sky-400/30 bg-sky-400/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-300 tabular-nums sm:px-3 sm:text-xs">
                {activeIndex + 1} / {items.length}
              </span>
              {current.specTag && (
                <span className="hidden shrink-0 font-mono text-xs tracking-wider text-slate-400 uppercase md:inline">
                  {current.specTag}
                </span>
              )}
              <p className="truncate text-xs font-medium text-slate-100 sm:text-sm">
                {current.shortLabel[lang]}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoomIdx === 0}
                className={controlOrbClass}
                aria-label={lang === 'vi' ? 'Thu nhỏ' : 'Zoom out'}
              >
                <ZoomOut className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => setZoomIdx(0)}
                className="photo-chip-glass inline-flex h-9 min-w-[52px] cursor-pointer items-center justify-center rounded-full px-2 font-mono text-[11px] font-semibold tabular-nums transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:brightness-125 active:translate-y-0 active:scale-[0.95] sm:h-10 sm:min-w-[60px] sm:px-2.5 sm:text-xs"
                aria-label={UI_COPY.zoomReset[lang]}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoomIdx === ZOOM_LEVELS.length - 1}
                className={controlOrbClass}
                aria-label={lang === 'vi' ? 'Phóng to' : 'Zoom in'}
              >
                <ZoomIn className="h-4 w-4" strokeWidth={1.6} />
              </button>
              {zoomIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setZoomIdx(0)}
                  className="photo-chip-glass hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:brightness-125 active:translate-y-0 active:scale-[0.95] sm:inline-flex"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  {UI_COPY.zoomReset[lang]}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                data-dialog-close
                className={`${controlOrbClass} ml-0.5 sm:ml-1`}
                aria-label={UI_COPY.closeLightbox[lang]}
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Concentric Inspection Stage */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  className="photo-chip-glass absolute left-2 z-20 inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:scale-105 hover:brightness-125 active:translate-y-0 active:scale-[0.92] sm:left-5 sm:size-11"
                  aria-label={UI_COPY.prevPhoto[lang]}
                >
                  <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.65} />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="photo-chip-glass absolute right-2 z-20 inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition duration-250 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:scale-105 hover:brightness-125 active:translate-y-0 active:scale-[0.92] sm:right-5 sm:size-11"
                  aria-label={UI_COPY.nextPhoto[lang]}
                >
                  <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.65} />
                </button>
              </>
            )}

            <div
              className={`flex h-full w-full p-2.5 sm:p-8 ${
                zoom > 1
                  ? 'items-start justify-start overflow-auto'
                  : 'items-center justify-center overflow-hidden'
              }`}
              onClick={(e) => {
                if (e.target === e.currentTarget) onClose()
              }}
            >
              <AnimatePresence mode="popLayout" initial={false} custom={navDir}>
                <motion.div
                  key={current.id}
                  custom={navDir}
                  variants={motionOff ? undefined : SLIDE_VARIANTS}
                  initial={motionOff ? false : 'enter'}
                  animate="center"
                  exit={motionOff ? undefined : 'exit'}
                  transition={{
                    x: { type: 'spring', stiffness: 280, damping: 26, mass: 0.9 },
                    scale: { type: 'spring', stiffness: 300, damping: 28 },
                    opacity: { duration: 0.2 },
                  }}
                  onClick={cycleZoom}
                  style={{
                    width: zoom === 1 ? 'min(100%, 1080px)' : `${Math.round(zoom * 980)}px`,
                    height: zoom === 1 ? 'min(100%, 70vh)' : `${Math.round(zoom * 560)}px`,
                  }}
                  className={`relative shrink-0 overflow-hidden rounded-[18px] border border-white/20 shadow-[0_28px_68px_-18px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[width,height] duration-250 ease-[var(--ease-expo)] sm:rounded-[24px] ${
                    current.lightPaperBackdrop ? 'schematic-paper p-2 sm:p-3' : 'bg-[#090d14]'
                  } ${zoom < 2.5 ? 'cursor-zoom-in' : 'cursor-zoom-out'}`}
                >
                  <HardwareImage
                    src={current.src}
                    fallbackSrc={current.fallbackSrc}
                    filename={current.filename}
                    alt={current.caption[lang]}
                    lang={lang}
                    specTag={current.specTag}
                    variant={current.category ?? 'hardware'}
                    lightPaperBackdrop={current.lightPaperBackdrop}
                    imgClassName="object-contain"
                    eager
                  />
                  {!motionOff && slideSeq > 0 && (
                    <motion.div
                      key={`lb-wave-${slideSeq}`}
                      aria-hidden="true"
                      initial={{ x: navDir > 0 ? '-120%' : '120%', opacity: 0 }}
                      animate={{ x: navDir > 0 ? '260%' : '-160%', opacity: [0, 0.52, 0] }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[34%] -skew-x-12"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(186,230,253,0.12) 32%, rgba(255,255,255,0.34) 50%, rgba(125,211,252,0.12) 68%, transparent 100%)',
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Caption, Keyboard Chips & Tactile Thumbnail Strip */}
          <div className="border-t border-white/12 bg-[#0b1220]/82 px-3 py-2.5 sm:px-6 sm:py-3.5 md:backdrop-blur-xl">
            <div className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:gap-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <p className="line-clamp-3 text-xs leading-relaxed text-slate-200 sm:line-clamp-none sm:text-sm">
                  {current.caption[lang]}
                </p>
                <div className="hidden shrink-0 items-center gap-1.5 font-mono text-[11px] text-slate-400 sm:flex">
                  <kbd className="rounded-md border border-white/15 bg-white/8 px-1.5 py-0.5 text-slate-200">
                    ←
                  </kbd>
                  <kbd className="rounded-md border border-white/15 bg-white/8 px-1.5 py-0.5 text-slate-200">
                    →
                  </kbd>
                  <kbd className="rounded-md border border-white/15 bg-white/8 px-1.5 py-0.5 text-slate-200">
                    Esc
                  </kbd>
                </div>
              </div>

              {items.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pt-0.5 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {items.map((item, index) => {
                    const selected = index === activeIndex
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectIndex(index)}
                        className={`group relative h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.95] sm:h-14 sm:w-20 ${
                          selected
                            ? 'border-sky-400 ring-2 ring-sky-400/35'
                            : 'border-white/14 opacity-65 hover:border-white/30 hover:opacity-100'
                        }`}
                        aria-label={item.shortLabel[lang]}
                        aria-pressed={selected}
                      >
                        {selected && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-2 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
                          />
                        )}
                        <HardwareImage
                          src={item.src}
                          fallbackSrc={item.fallbackSrc}
                          filename={item.filename}
                          alt={item.shortLabel[lang]}
                          lang={lang}
                          variant={item.category ?? 'hardware'}
                          lightPaperBackdrop={item.lightPaperBackdrop}
                          compact
                        />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
