import { useCallback, useMemo, useState } from 'react'
import { MotionConfig } from 'motion/react'
import CaseStudyModal from '@/components/CaseStudyModal'
import ImageLightbox from '@/components/ImageLightbox'
import StudioLightBackdrop from '@/components/StudioLightBackdrop'
import { StudioHeader } from '@/components/StudioControls'
import {
  StudioContact,
  StudioFooter,
  StudioHero,
  StudioInternship,
  StudioProjects,
  StudioSkills,
} from '@/components/StudioSections'
import Toast from '@/components/Toast'
import { NAV_SECTIONS, type GalleryItem, type ProjectItem } from '@/data/portfolioData'
import { useActiveSection } from '@/hooks/useActiveSection'
import { useCopyFeedback } from '@/hooks/useCopyFeedback'
import { useLanguage } from '@/hooks/useLanguage'
import { useTheme } from '@/hooks/useTheme'

export default function App() {
  const { lang, pillLang, isTransitioning, setLang } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const { copiedKey, toastMessage, copyText, dismissToast } = useCopyFeedback()

  const sectionIds = useMemo(() => NAV_SECTIONS.map((s) => s.id), [])
  const activeSection = useActiveSection(sectionIds)

  const [lightboxItems, setLightboxItems] = useState<GalleryItem[]>([])
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [project, setProject] = useState<ProjectItem | null>(null)
  const closeProject = useCallback(() => setProject(null), [])

  const handleOpenLightbox = useCallback((items: GalleryItem[], index: number) => {
    setLightboxItems(items)
    setLightboxIndex(index)
  }, [])

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null)
  }, [])

  return (
    <MotionConfig reducedMotion="never">
      <div className="isolate min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] selection:bg-[var(--accent-soft)] selection:text-[var(--accent-text)]">
        <StudioLightBackdrop />
        <StudioHeader
          lang={lang}
          pillLang={pillLang}
          setLang={setLang}
          theme={theme}
          toggleTheme={toggleTheme}
          active={activeSection}
        />

        <div
          data-lang-transition={isTransitioning ? 'switching' : 'idle'}
          className={`lang-transition-stage ${isTransitioning ? 'is-switching' : ''}`}
        >
          <main id="main-content" tabIndex={-1}>
            <StudioHero lang={lang} copied={copiedKey} copy={copyText} />
            <StudioProjects lang={lang} openGallery={handleOpenLightbox} openCase={setProject} />
            <StudioInternship lang={lang} openGallery={handleOpenLightbox} />
            <StudioSkills lang={lang} />
            <StudioContact lang={lang} copied={copiedKey} copy={copyText} />
          </main>
          <StudioFooter lang={lang} />
        </div>

        <CaseStudyModal
          project={project}
          lang={lang}
          onClose={closeProject}
          onOpenLightbox={handleOpenLightbox}
        />

        <ImageLightbox
          items={lightboxItems}
          activeIndex={lightboxIndex}
          lang={lang}
          onClose={handleCloseLightbox}
          onSelect={setLightboxIndex}
        />

        <Toast lang={lang} message={toastMessage} onDismiss={dismissToast} />

        <div
          id="liquid-theme-wave"
          data-testid="liquid-theme-wave"
          aria-hidden="true"
          className="liquid-theme-wave"
        />
      </div>
    </MotionConfig>
  )
}
