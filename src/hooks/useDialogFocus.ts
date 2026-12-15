import { useEffect, type RefObject } from 'react'

const stack: HTMLElement[] = []
let previousOverflow = ''

export default function useDialogFocus(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  close: () => void,
) {
  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!stack.length) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    stack.push(dialog)
    const controls = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]',
        ),
      ).filter((el) => el.getClientRects().length)
    const focusFirst = () =>
      (dialog.querySelector<HTMLElement>('[data-dialog-close]') ?? controls()[0] ?? dialog).focus({
        preventScroll: true,
      })
    focusFirst()
    const key = (event: KeyboardEvent) => {
      if (stack.at(-1) !== dialog) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close()
      }
      if (event.key === 'Tab') {
        const focusable = controls()
        if (!focusable.length) {
          event.preventDefault()
          dialog.focus()
          return
        }
        const index = focusable.indexOf(document.activeElement as HTMLElement)
        if (index === -1 || (event.shiftKey ? index === 0 : index === focusable.length - 1)) {
          event.preventDefault()
          focusable[event.shiftKey ? focusable.length - 1 : 0].focus()
        }
      }
    }
    const guard = (event: FocusEvent) => {
      if (stack.at(-1) === dialog && event.target instanceof Node && !dialog.contains(event.target)) {
        focusFirst()
      }
    }
    document.addEventListener('keydown', key, true)
    document.addEventListener('focusin', guard)
    return () => {
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('focusin', guard)
      const index = stack.indexOf(dialog)
      if (index >= 0) stack.splice(index, 1)
      if (!stack.length) document.body.style.overflow = previousOverflow
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [ref, open, close])
}
