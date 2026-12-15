import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import type { Lang } from '@/data/portfolioData'
import { isMotionDisabled } from './LiquidDropletTrack'

interface ToastProps {
  message: string | null
  onDismiss: () => void
  lang: Lang
}

export default function Toast({ message, onDismiss, lang }: ToastProps) {
  const motionOff = isMotionDisabled()

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={motionOff ? false : { opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={motionOff ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          role="status"
          aria-live="polite"
          className="liquid-glass-elevated fixed right-4 bottom-5 z-[80] flex max-w-[calc(100vw-2rem)] items-center gap-3 overflow-hidden rounded-full px-4 py-2 text-sm font-medium text-[var(--ink-primary)] sm:right-6 sm:bottom-6 sm:max-w-md"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-55"
            style={{ background: 'var(--glass-top-gleam)' }}
          />
          {(message.startsWith('Copied') || message.startsWith('Đã sao chép')) && (
            <motion.span
              initial={motionOff ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--telemetry-emerald-soft)] text-[var(--telemetry-emerald)]"
            >
              <Check className="size-3.5" strokeWidth={2.2} />
            </motion.span>
          )}
          <span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">{message}</span>
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--ink-muted)] transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 hover:bg-[var(--btn-secondary-hover)] hover:text-[var(--ink-primary)] active:translate-y-0 active:scale-[0.93]"
            aria-label={lang === 'vi' ? 'Đóng thông báo' : 'Dismiss notification'}
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
