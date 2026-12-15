import { useCallback, useEffect, useRef, useState } from 'react'

export type CopyKey = 'email' | 'phone'

async function writeClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export function useCopyFeedback() {
  const [copiedKey, setCopiedKey] = useState<CopyKey | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const keyTimerRef = useRef<number | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (keyTimerRef.current) window.clearTimeout(keyTimerRef.current)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const copyText = useCallback(
    async (key: CopyKey, text: string, message: string, failure: string) => {
      const ok = await writeClipboard(text)
      setCopiedKey(ok ? key : null)
      setToastMessage(ok ? message : failure)

      if (keyTimerRef.current) window.clearTimeout(keyTimerRef.current)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)

      keyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null)
      }, 2000)

      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null)
      }, 2800)
    },
    [],
  )

  const dismissToast = useCallback(() => {
    setToastMessage(null)
  }, [])

  return { copiedKey, toastMessage, copyText, dismissToast }
}
