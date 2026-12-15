import { useCallback, useEffect, useState } from 'react'
import type { Lang } from '@/data/portfolioData'

const STORAGE_KEY = 'ngb-portfolio-lang'

function getInitialLang(): Lang {
  if (typeof window === 'undefined') return 'vi'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'vi' || saved === 'en') return saved
  } catch {
    // ignore storage errors
  }
  return 'vi'
}

export function useLanguage() {
  const [lang, setLangState] = useState<Lang>(() => getInitialLang())

  useEffect(() => {
    document.documentElement.lang = lang
    document.title =
      lang === 'vi'
        ? 'Nguyễn Gia Bảo — Portfolio Hệ thống Nhúng, Firmware & AIoT'
        : 'Nguyen Gia Bao — Embedded Systems, Firmware & AIoT Portfolio'
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignore storage errors
    }
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
  }, [])

  return { lang, setLang }
}
