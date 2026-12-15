import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { UI_COPY, type GalleryItem, type Lang } from '@/data/portfolioData'
import HardwareImage from './HardwareImage'
import useDialogFocus from '@/hooks/useDialogFocus'

interface ImageLightboxProps {
  items: GalleryItem[]
  activeIndex: number | null
  lang: Lang
  onClose: () => void
  onSelect: (index: number) => void
}

const ZOOM_LEVELS = [1, 1.75, 2.5] as const

export default function ImageLightbox({
  items,
  activeIndex,
  lang,
  onClose,
  onSelect,
}: ImageLightboxProps) {
  const [zoomIdx, setZoomIdx] = useState(0)

  const isOpen = activeIndex !== null && items.length > 0 && activeIndex < items.length
  const current = isOpen ? items[activeIndex] : null
  const zoom = ZOOM_LEVELS[zoomIdx]
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocus(dialog, isOpen, onClose)

  useEffect(() => {
    setZoomIdx(0)
  }, [activeIndex])

  const goPrev = useCallback(() => {
    if (activeIndex === null) return
    onSelect((activeIndex - 1 + items.length) % items.length)
  }, [activeIndex, items.length, onSelect])

  const goNext = useCallback(() => {
    if (activeIndex === null) return
    onSelect((activeIndex + 1) % items.length)
  }, [activeIndex, items.length, onSelect])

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
  }, [isOpen, onClose, goPrev, goNext, zoomIn, zoomOut])

  return (
    <AnimatePresence>
      {isOpen && current && activeIndex !== null && (
        <motion.div
          ref={dialog}
          tabIndex={-1}
          data-testid="photo-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[70] flex flex-col bg-[#07090d]/85 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label={current.caption[lang]}
        >
          {/* Top Crisp Carbon Toolbar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0d1016]/95 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 font-mono text-xs font-semibold text-blue-300 tabular-nums">
                {activeIndex + 1} / {items.length}
              </span>
              {current.specTag && (
                <span className="hidden shrink-0 font-mono text-xs tracking-wider text-slate-400 uppercase md:inline">
                  {current.specTag}
                </span>
              )}
              <p className="truncate text-sm font-medium text-slate-100">
                {current.shortLabel[lang]}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoomIdx === 0}
                className="inline-flex size-10 items-center justify-center rounded-full border border-white/14 bg-[#161b24] text-slate-200 transition hover:border-white/25 hover:bg-[#1e2532] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35"
                aria-label={lang === 'vi' ? 'Thu nhỏ' : 'Zoom out'}
              >
                <ZoomOut className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setZoomIdx(0)}
                className="inline-flex h-10 min-w-[60px] items-center justify-center rounded-full border border-white/14 bg-[#161b24] px-2.5 font-mono text-xs font-semibold text-slate-100 tabular-nums transition hover:border-white/25 hover:bg-[#1e2532] active:scale-[0.97]"
                aria-label={UI_COPY.zoomReset[lang]}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoomIdx === ZOOM_LEVELS.length - 1}
                className="inline-flex size-10 items-center justify-center rounded-full border border-white/14 bg-[#161b24] text-slate-200 transition hover:border-white/25 hover:bg-[#1e2532] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35"
                aria-label={lang === 'vi' ? 'Phóng to' : 'Zoom in'}
              >
                <ZoomIn className="h-4 w-4" strokeWidth={1.5} />
              </button>
              {zoomIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setZoomIdx(0)}
                  className="hidden h-10 items-center gap-1.5 rounded-full border border-white/14 bg-[#161b24] px-3.5 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:bg-[#1e2532] sm:inline-flex"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {UI_COPY.zoomReset[lang]}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                data-dialog-close
                className="ml-1 inline-flex size-10 items-center justify-center rounded-full border border-white/18 bg-[#1e2532] text-white transition hover:border-white/30 hover:bg-[#273041] active:scale-[0.97]"
                aria-label={UI_COPY.closeLightbox[lang]}
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Concentric Double-Bezel Inspection Stage */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  className="absolute left-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/16 bg-[#161b24] text-white shadow-lg transition hover:border-white/30 hover:bg-[#1e2532] active:scale-[0.96] sm:left-5"
                  aria-label={UI_COPY.prevPhoto[lang]}
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="absolute right-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/16 bg-[#161b24] text-white shadow-lg transition hover:border-white/30 hover:bg-[#1e2532] active:scale-[0.96] sm:right-5"
                  aria-label={UI_COPY.nextPhoto[lang]}
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </>
            )}

            <div
              className={`flex h-full w-full p-4 sm:p-8 ${zoom > 1 ? 'items-start justify-start overflow-auto' : 'items-center justify-center overflow-hidden'}`}
              onClick={(e) => {
                if (e.target === e.currentTarget) onClose()
              }}
            >
              <motion.div
                key={current.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                onClick={cycleZoom}
                style={{
                  width: zoom === 1 ? 'min(100%, 1080px)' : `${Math.round(zoom * 980)}px`,
                  height: zoom === 1 ? 'min(100%, 70vh)' : `${Math.round(zoom * 560)}px`,
                }}
                className={`relative shrink-0 overflow-hidden rounded-2xl border border-white/14 shadow-2xl transition-[width,height] duration-250 ${
                  current.lightPaperBackdrop ? 'schematic-paper p-3' : 'bg-[#090b0e]'
                } ${
                  zoom < 2.5 ? 'cursor-zoom-in' : 'cursor-zoom-out'
                }`}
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
              </motion.div>
            </div>
          </div>

          {/* Caption, Keyboard Chips & Thumbnail Strip */}
          <div className="border-t border-white/10 bg-[#0d1016]/95 px-4 py-3.5 sm:px-6">
            <div className="mx-auto flex max-w-5xl flex-col gap-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <p className="text-sm leading-relaxed text-slate-200">{current.caption[lang]}</p>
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
                <div className="flex gap-2 overflow-x-auto pb-0.5">
                  {items.map((item, index) => {
                    const selected = index === activeIndex
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelect(index)}
                        className={`group relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border transition ${
                          selected
                            ? 'border-blue-400 ring-2 ring-blue-500/35'
                            : 'border-white/12 opacity-60 hover:opacity-100'
                        }`}
                        aria-label={item.shortLabel[lang]}
                        aria-pressed={selected}
                      >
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
