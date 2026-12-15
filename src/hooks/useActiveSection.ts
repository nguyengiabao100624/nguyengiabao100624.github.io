import { useEffect, useState } from 'react'

export function useActiveSection(sectionIds: readonly string[]) {
  const [activeId, setActiveId] = useState<string>(sectionIds[0] ?? 'profile')

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    const update = () => {
      const last = elements[elements.length - 1]
      if (
        last.getBoundingClientRect().top < window.innerHeight &&
        document.documentElement.scrollHeight - window.scrollY - window.innerHeight < 4
      ) {
        setActiveId(last.id)
        return
      }
      const probe = Math.min(window.innerHeight * 0.24, 180)
      setActiveId(
        [...elements].reverse().find((el) => el.getBoundingClientRect().top <= probe)?.id ??
          elements[0].id,
      )
    }
    const observer = new IntersectionObserver(update, { rootMargin: '-23% 0px -76% 0px' })
    elements.forEach((el) => observer.observe(el))
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update)
    }
  }, [sectionIds])

  return activeId
}
