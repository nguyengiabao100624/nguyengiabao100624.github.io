import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/e144490a-9a1b-463e-9652-12a68ce6176c/v7',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4210
const BASE_URL = `http://127.0.0.1:${PORT}`

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function assert(condition, message) {
  if (!condition) {
    throw new Error(`V7 QA GATE FAILED: ${message}`)
  }
}

async function waitForServer(url, timeoutMs = 18000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 220))
  }
  throw new Error(`Preview server at ${url} did not start within ${timeoutMs}ms`)
}

/**
 * Gate 1: Drive a 1.4s continuous programmatic rAF scroll (0 -> maxScroll -> 0)
 * while PCG, PPG, Maze, Morphing Header, and Liquid Glass render live.
 */
async function measureLiveScrollFps(page, label) {
  const stats = await page.evaluate(async () => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    // Warm up 2 animation frames so CDP evaluation resume latency is excluded
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const durationMs = 1400
    const halfMs = durationMs / 2
    const frameDeltas = []

    await new Promise((resolve) => {
      const tStart = performance.now()
      let prev = tStart

      const step = (now) => {
        const dt = now - prev
        prev = now
        if (dt > 0) frameDeltas.push(dt)

        const elapsed = now - tStart
        let targetY = 0
        if (elapsed <= halfMs) {
          const p = Math.min(1, elapsed / halfMs)
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          targetY = maxScroll * eased
        } else {
          const p = Math.min(1, (elapsed - halfMs) / halfMs)
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          targetY = maxScroll * (1 - eased)
        }

        window.scrollTo({ top: targetY, behavior: 'instant' })

        if (elapsed < durationMs) {
          requestAnimationFrame(step)
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' })
          resolve()
        }
      }

      requestAnimationFrame(step)
    })

    const totalFrames = frameDeltas.length
    const totalMs = frameDeltas.reduce((a, b) => a + b, 0)
    const avgFps = Number(((totalFrames * 1000) / Math.max(1, totalMs)).toFixed(2))
    const sorted = [...frameDeltas].sort((a, b) => a - b)
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
    const p95FrameMs = Number((sorted[p95Idx] || 0).toFixed(2))
    const maxFrameMs = Number((sorted[sorted.length - 1] || 0).toFixed(2))

    return {
      maxScrollPx: Math.round(maxScroll),
      totalFrames,
      totalMs: Math.round(totalMs),
      avgFps,
      p95FrameMs,
      maxFrameMs,
    }
  })

  assert(
    stats.avgFps >= 55,
    `${label}: Expected avgFps >= 55, got ${stats.avgFps} fps (p95=${stats.p95FrameMs}ms, max=${stats.maxFrameMs}ms)`,
  )
  assert(
    stats.maxFrameMs < 120,
    `${label}: Frame freeze detected! maxFrameMs=${stats.maxFrameMs}ms`,
  )
  await page.waitForTimeout(350)
  return stats
}

async function scrollToInstant(page, selector, offset = 74) {
  await page.evaluate(
    ({ sel, off }) => {
      const el = document.querySelector(sel)
      if (!el) return
      const y = el.getBoundingClientRect().top + window.scrollY - off
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
    },
    { sel: selector, off: offset },
  )
  await page.waitForTimeout(480)
}

async function auditContentAndImages(page, label) {
  await page.evaluate(async () => {
    const step = 380
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 45))
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
    await new Promise((r) => setTimeout(r, 220))
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
  await page.waitForTimeout(550)

  const check = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src'),
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      opacity: Number(getComputedStyle(img).opacity),
    }))
    const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth <= 0 || i.opacity < 0.85)
    const text = document.body.innerText || ''
    const harvard = (text.match(/harvard/gi) || []).length
    const gpa = (text.match(/\bgpa\b/gi) || []).length
    const emojis = (text.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length
    const dashedTags = Array.from(document.querySelectorAll('li')).filter(
      (li) => getComputedStyle(li).borderTopStyle === 'dashed',
    ).length

    return {
      imgCount: imgs.length,
      brokenImgs,
      harvard,
      gpa,
      emojis,
      dashedTags,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }
  })

  assert(check.imgCount >= 8, `${label}: Expected >= 8 images, found ${check.imgCount}`)
  assert(check.brokenImgs.length === 0, `${label}: Broken images: ${JSON.stringify(check.brokenImgs)}`)
  assert(check.harvard === 0, `${label}: Found ${check.harvard} "Harvard" occurrences!`)
  assert(check.gpa === 0, `${label}: Found ${check.gpa} "GPA" occurrences!`)
  assert(check.emojis === 0, `${label}: Found ${check.emojis} emojis!`)
  assert(check.dashedTags >= 3, `${label}: Expected >= 3 dashed Basic/Cơ bản tags, got ${check.dashedTags}`)
  assert(
    check.scrollWidth <= check.clientWidth,
    `${label}: Horizontal overflow (${check.scrollWidth} > ${check.clientWidth})`,
  )
  return check
}

/**
 * Gate 5: Exhaustive Mobile Fit Audit across all 6 sections at 360px / 390px
 */
async function auditMobileLayout(page, label) {
  const baseCheck = await auditContentAndImages(page, label)

  const metrics = await page.evaluate(() => {
    const clientW = document.documentElement.clientWidth
    const segmentIds = [
      'language-pill',
      'hardware-views',
      'shcare-pcg-pill',
      'project-filter',
      'skills-filter',
    ]

    const segments = segmentIds.map((id) => {
      const el = document.querySelector(`[data-droplet-track="${id}"]`) || document.getElementById(id)
      if (!el) return { id, missing: true }
      const r = el.getBoundingClientRect()
      const btns = Array.from(el.querySelectorAll('[data-droplet-item]'))
      const tops = btns.map((b) => Math.round(b.getBoundingClientRect().top))
      const topSpread = tops.length ? Math.max(...tops) - Math.min(...tops) : 0
      return {
        id,
        missing: false,
        height: Number(r.height.toFixed(2)),
        width: Number(r.width.toFixed(2)),
        left: Number(r.left.toFixed(2)),
        right: Number(r.right.toFixed(2)),
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        topSpread,
      }
    })

    // Hero 1-line H1 check
    const h1 = document.querySelector('#profile h1')
    const h1Rect = h1 ? h1.getBoundingClientRect() : null

    // MazeSolverMicroGrid metadata cards check
    const orb = document.querySelector('[data-testid="maze-robot-orb"]')
    const mazeRoot = orb?.closest('.liquid-glass-recessed')
    const mazeCards = mazeRoot
      ? Array.from(mazeRoot.querySelectorAll('.space-y-2 > div, .flex-1 > div')).map((d) => {
          const r = d.getBoundingClientRect()
          return {
            text: (d.textContent || '').trim().slice(0, 32),
            width: Number(r.width.toFixed(2)),
            height: Number(r.height.toFixed(2)),
          }
        })
      : []

    // Contact email copy row check
    const emailBtn = Array.from(document.querySelectorAll('#contact button')).find((b) =>
      (b.getAttribute('aria-label') || '').includes('nguyengiabao100624@gmail.com'),
    )
    const emailRow = emailBtn?.parentElement
    const emailRowRect = emailRow ? emailRow.getBoundingClientRect() : null

    // Mobile GPU backdrop-filter offload check
    const headerShell = document.querySelector('[data-testid="header-glass-shell"]')
    const firstCard = document.querySelector('.liquid-glass')
    const headerBackdrop = headerShell
      ? getComputedStyle(headerShell).backdropFilter ||
        getComputedStyle(headerShell).webkitBackdropFilter
      : ''
    const cardBackdrop = firstCard
      ? getComputedStyle(firstCard).backdropFilter ||
        getComputedStyle(firstCard).webkitBackdropFilter
      : ''

    return {
      clientW,
      scrollWidth: document.documentElement.scrollWidth,
      h1Height: h1Rect ? Number(h1Rect.height.toFixed(2)) : 0,
      segments,
      mazeCards,
      emailRow: emailRowRect
        ? {
            left: Number(emailRowRect.left.toFixed(2)),
            right: Number(emailRowRect.right.toFixed(2)),
            width: Number(emailRowRect.width.toFixed(2)),
            height: Number(emailRowRect.height.toFixed(2)),
          }
        : null,
      gpuOffload: {
        headerBackdrop,
        cardBackdrop,
      },
    }
  })

  assert(
    metrics.scrollWidth <= metrics.clientW,
    `${label}: Document overflow (${metrics.scrollWidth} > ${metrics.clientW})`,
  )
  assert(
    metrics.h1Height > 0 && metrics.h1Height <= 58,
    `${label}: Hero H1 wrapped onto multiple lines! height=${metrics.h1Height}px`,
  )

  for (const seg of metrics.segments) {
    assert(!seg.missing, `${label}: Missing Segments track #${seg.id}`)
    assert(
      seg.height > 0 && seg.height <= 52,
      `${label}: Segments #${seg.id} wrapped onto multiple rows! height=${seg.height}px (expected <= 52px)`,
    )
    assert(
      seg.topSpread <= 2,
      `${label}: Segments #${seg.id} buttons did not align on 1 single row (topSpread=${seg.topSpread}px)`,
    )
    assert(
      seg.left >= -0.5 && seg.right <= metrics.clientW + 0.5,
      `${label}: Segments #${seg.id} overflowed viewport [${seg.left}, ${seg.right}] vs clientW=${metrics.clientW}`,
    )
  }

  assert(metrics.mazeCards.length === 3, `${label}: Expected 3 Maze metadata cards, found ${metrics.mazeCards.length}`)
  for (const card of metrics.mazeCards) {
    assert(
      card.width >= 180,
      `${label}: Maze metadata card "${card.text}" crushed at width=${card.width}px (expected >= 180px)`,
    )
  }

  assert(metrics.emailRow !== null, `${label}: Contact email row not found`)
  assert(
    metrics.emailRow.left >= 0 &&
      metrics.emailRow.right <= metrics.clientW + 0.5 &&
      metrics.emailRow.height <= 56,
    `${label}: Contact email row out of bounds or wrapped! ${JSON.stringify(metrics.emailRow)} vs clientW=${metrics.clientW}`,
  )

  assert(
    metrics.gpuOffload.headerBackdrop.includes('blur'),
    `${label}: Sticky .liquid-header lost real optical backdrop-filter! got "${metrics.gpuOffload.headerBackdrop}"`,
  )
  assert(
    metrics.gpuOffload.cardBackdrop === 'none',
    `${label}: Mobile .liquid-glass card did not offload backdrop-filter! got "${metrics.gpuOffload.cardBackdrop}"`,
  )

  return { ...baseCheck, ...metrics }
}

async function main() {
  const srv = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: PROJECT_ROOT,
      shell: true,
      stdio: 'ignore',
      windowsHide: true,
    },
  )
  srv.unref()

  const consoleErrors = []
  const pageErrors = []
  const report = {
    pdfs: [],
    gate1ScrollFps: {},
    gate2MorphingHeader: {},
    gate3ProfileIcon: {},
    gate4LanguageTransition: {},
    gate5MobileFit: {},
    gate6ZeroRegressions: {},
    screenshots: {},
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    console.log(`[OK] Vite preview server ready on ${BASE_URL}`)

    for (const pdfPath of ['/cv/Nguyen_Gia_Bao_CV_VI.pdf', '/cv/Nguyen_Gia_Bao_CV_EN.pdf']) {
      const res = await fetch(`${BASE_URL}${pdfPath}`)
      assert(res.status === 200, `${pdfPath} HTTP ${res.status}`)
      const buf = new Uint8Array(await res.arrayBuffer())
      const header = String.fromCharCode(...buf.slice(0, 5))
      assert(header === '%PDF-', `${pdfPath} header "${header}" !== "%PDF-"`)
      report.pdfs.push({ path: pdfPath, status: res.status, kb: Math.round(buf.byteLength / 1024), header })
    }
    console.log('[OK] Both VI & EN CV PDFs verified (HTTP 200, %PDF-)')

    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true })

    /* ========================================================================
       DESKTOP 1680x940 — Gates 1 (Desktop FPS), 2 (Morphing Header),
       3 (Enlarged 3D Profile Icon), 4 (VI <-> EN Transition), 6 (Hover Isolation)
       ======================================================================== */
    const deskCtx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1680, height: 940 },
      deviceScaleFactor: 2,
    })
    const deskPage = await deskCtx.newPage()
    deskPage.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[1680] ${m.text()}`))
    deskPage.on('pageerror', (e) => pageErrors.push(`[1680] ${e.message}`))

    await deskPage.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await deskPage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await deskPage.evaluate(() => document.fonts.ready)

    const deskContent = await auditContentAndImages(deskPage, 'Desktop 1680x940 Dark VI')

    // Gate 1A: Desktop 1680x940 Live Scroll FPS
    report.gate1ScrollFps.desktop1680 = await measureLiveScrollFps(
      deskPage,
      'Desktop 1680x940 Live Scroll',
    )
    console.log('[OK] Gate 1A Desktop 1680x940 Scroll FPS:', report.gate1ScrollFps.desktop1680)

    // Gate 2: Morphing Top-Dock <-> Floating Liquid Glass Capsule Header (1680x940)
    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(600)

    const morphMetrics = await deskPage.evaluate(async () => {
      const bar = document.querySelector('[data-testid="morphing-header-bar"]')
      const shell = document.querySelector('[data-testid="header-glass-shell"]')
      const orb = document.querySelector('[data-testid="header-profile-orb"]')
      const cvBtn = bar?.querySelector('a[download]')
      if (!bar || !shell || !orb || !cvBtn) {
        throw new Error('Missing morphing header test elements')
      }

      const waitMs = (targetMs, t0) =>
        new Promise((resolve) => {
          const poll = () => {
            if (performance.now() - t0 >= targetMs) resolve()
            else requestAnimationFrame(poll)
          }
          setTimeout(poll, Math.max(0, targetMs - 14))
        })

      const clientW = document.documentElement.clientWidth
      const readHeader = () => {
        const br = bar.getBoundingClientRect()
        const or = orb.getBoundingClientRect()
        const cr = cvBtn.getBoundingClientRect()
        return {
          shellOpacity: Number(Number(getComputedStyle(shell).opacity).toFixed(3)),
          top: Number(br.top.toFixed(2)),
          width: Number(br.width.toFixed(2)),
          brandLeftGap: Number(or.left.toFixed(2)),
          cvRightGap: Number((clientW - cr.right).toFixed(2)),
        }
      }

      const topInitial = readHeader()

      // Scroll down to y = 260 -> sample mid-contraction at t = 110ms and settled at t = 560ms
      const tDown = performance.now()
      window.scrollTo({ top: 260, behavior: 'instant' })
      await waitMs(110, tDown)
      const downMid110 = readHeader()
      await waitMs(560, tDown)
      const downSettled560 = readHeader()

      // Scroll back to y = 0 -> sample mid-expansion ("đẩy ra") at t = 110ms and settled at t = 560ms
      const tUp = performance.now()
      window.scrollTo({ top: 0, behavior: 'instant' })
      await waitMs(110, tUp)
      const upMid110 = readHeader()
      await waitMs(560, tUp)
      const upSettled560 = readHeader()

      return { clientW, topInitial, downMid110, downSettled560, upMid110, upSettled560 }
    })

    assert(morphMetrics.topInitial.shellOpacity === 0, `Expected top shell opacity 0, got ${morphMetrics.topInitial.shellOpacity}`)
    assert(morphMetrics.topInitial.top <= 8, `Expected top <= 8px, got ${morphMetrics.topInitial.top}px`)
    assert(morphMetrics.topInitial.width >= 1580, `Expected top width >= 1580px, got ${morphMetrics.topInitial.width}px`)
    assert(
      morphMetrics.topInitial.brandLeftGap >= 26 && morphMetrics.topInitial.brandLeftGap <= 40,
      `Expected left brand ~32px from left edge, got ${morphMetrics.topInitial.brandLeftGap}px`,
    )
    assert(
      morphMetrics.topInitial.cvRightGap >= 26 && morphMetrics.topInitial.cvRightGap <= 40,
      `Expected right CV pill ~32px from right edge, got ${morphMetrics.topInitial.cvRightGap}px`,
    )
    assert(
      morphMetrics.downMid110.width > 1280 && morphMetrics.downMid110.width < morphMetrics.topInitial.width - 15,
      `Expected mid-contraction width in (1280, ${morphMetrics.topInitial.width}), got ${morphMetrics.downMid110.width}px`,
    )
    assert(
      morphMetrics.downSettled560.shellOpacity === 1 &&
        Math.round(morphMetrics.downSettled560.width) === 1280 &&
        Math.round(morphMetrics.downSettled560.top) === 16,
      `Unexpected scrolled settled capsule metrics: ${JSON.stringify(morphMetrics.downSettled560)}`,
    )
    assert(
      morphMetrics.upMid110.width > 1280 && morphMetrics.upMid110.width < morphMetrics.topInitial.width - 15,
      `Expected mid-expansion width in (1280, ${morphMetrics.topInitial.width}), got ${morphMetrics.upMid110.width}px`,
    )
    assert(
      morphMetrics.upSettled560.shellOpacity === 0 &&
        morphMetrics.upSettled560.width >= 1580 &&
        morphMetrics.upSettled560.top <= 8,
      `Unexpected return-to-top settled metrics: ${JSON.stringify(morphMetrics.upSettled560)}`,
    )
    report.gate2MorphingHeader = morphMetrics
    console.log('[OK] Gate 2 Morphing Header Top-Dock <-> Liquid Glass Capsule verified:', morphMetrics)

    // Gate 3: Enlarged 3D Liquid Glass Profile Icon (>= 30px inside 36x36px orb, zero "GB")
    const iconCheck = await deskPage.evaluate(() => {
      const orb = document.querySelector('[data-testid="header-profile-orb"]')
      const svg = orb?.querySelector('svg')
      if (!orb || !svg) return null
      const orbRect = orb.getBoundingClientRect()
      const svgRect = svg.getBoundingClientRect()
      return {
        orbWidth: Number(orbRect.width.toFixed(2)),
        orbHeight: Number(orbRect.height.toFixed(2)),
        svgWidth: Number(svgRect.width.toFixed(2)),
        svgHeight: Number(svgRect.height.toFixed(2)),
        orbText: (orb.textContent || '').trim(),
        clipBox: {
          x: Math.max(0, Math.floor(orbRect.left - 12)),
          y: Math.max(0, Math.floor(orbRect.top - 8)),
          width: 240,
          height: 54,
        },
      }
    })
    assert(iconCheck !== null, 'Missing [data-testid="header-profile-orb"] svg')
    assert(
      Math.round(iconCheck.orbWidth) === 36 && Math.round(iconCheck.orbHeight) === 36,
      `Expected 36x36px profile orb, got ${iconCheck.orbWidth}x${iconCheck.orbHeight}`,
    )
    assert(
      iconCheck.svgWidth >= 30 && iconCheck.svgHeight >= 30,
      `Expected enlarged profile SVG >= 30x30px, got ${iconCheck.svgWidth}x${iconCheck.svgHeight}`,
    )
    assert(iconCheck.orbText === '', `Expected "GB" monogram removed, found "${iconCheck.orbText}"`)
    report.gate3ProfileIcon = iconCheck
    console.log('[OK] Gate 3 Enlarged 3D Liquid Glass Profile Icon verified:', iconCheck)

    // Capture Desktop Dark screenshots (top + scrolled)
    report.screenshots.desktopTopDark = path.join(SCREENSHOT_DIR, 'desktop-top-dark.png')
    await deskPage.screenshot({ path: report.screenshots.desktopTopDark, fullPage: false })

    await scrollToInstant(deskPage, '#projects', 72)
    await deskPage.waitForTimeout(480)
    report.screenshots.desktopScrolledDark = path.join(SCREENSHOT_DIR, 'desktop-scrolled-dark.png')
    await deskPage.screenshot({ path: report.screenshots.desktopScrolledDark, fullPage: false })

    // Gate 6 (Hover Isolation): Hovering header nav links moves droplet 0.00px!
    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(550)
    const beforeHoverLeft = await deskPage.evaluate(
      () =>
        document
          .querySelector('[data-droplet-thumb="navbar-droplet"]')
          .getBoundingClientRect().left,
    )
    await deskPage.locator('header [data-droplet-item="projects"]').hover()
    await deskPage.waitForTimeout(140)
    await deskPage.locator('header [data-droplet-item="contact"]').hover()
    await deskPage.waitForTimeout(140)
    const afterHoverLeft = await deskPage.evaluate(
      () =>
        document
          .querySelector('[data-droplet-thumb="navbar-droplet"]')
          .getBoundingClientRect().left,
    )
    const hoverDeltaPx = Number(Math.abs(afterHoverLeft - beforeHoverLeft).toFixed(2))
    assert(hoverDeltaPx === 0, `Header droplet moved ${hoverDeltaPx}px on hover (expected 0px click-only isolation)!`)
    console.log('[OK] Gate 6 Header Droplet Hover-Isolation confirmed: 0px movement on hover')

    // Gate 4: Silky Zero-Jank VI <-> EN Language Switch Transition (VI -> EN and EN -> VI)
    const langTransitionProof = await deskPage.evaluate(async () => {
      const waitMs = (ms, t0) =>
        new Promise((resolve) => {
          const poll = () => {
            if (performance.now() - t0 >= ms) resolve()
            else requestAnimationFrame(poll)
          }
          setTimeout(poll, Math.max(0, ms - 12))
        })

      const track = document.querySelector('[data-droplet-track="language-pill"]')
      const thumb = document.querySelector('[data-droplet-thumb="language-pill"]')
      const stage = document.querySelector('.lang-transition-stage')
      const heroCvNodeBefore = document.querySelector('#profile a[download]')
      const headerCvNodeBefore = document.querySelector('header a[download]')
      if (!track || !thumb || !stage || !heroCvNodeBefore || !headerCvNodeBefore) {
        throw new Error('Missing language switch elements')
      }

      const runSwitch = async (targetLang) => {
        const btn = track.querySelector(`[data-droplet-item="${targetLang}"]`)
        const startRel = thumb.getBoundingClientRect().left - track.getBoundingClientRect().left
        const t0 = performance.now()
        btn.click()

        await waitMs(35, t0)
        const mid35Rel = thumb.getBoundingClientRect().left - track.getBoundingClientRect().left
        const mid35 = {
          glowing: thumb.getAttribute('data-droplet-glowing'),
          relLeft: Number(mid35Rel.toFixed(2)),
          deltaPx: Number(Math.abs(mid35Rel - startRel).toFixed(2)),
          isSwitchingClass: stage.classList.contains('is-switching'),
          dataAttr: stage.getAttribute('data-lang-transition'),
          stageOpacity: Number(Number(getComputedStyle(stage).opacity).toFixed(3)),
        }

        await waitMs(420, t0)
        const settled420Rel = thumb.getBoundingClientRect().left - track.getBoundingClientRect().left
        const settled420 = {
          docLang: document.documentElement.lang,
          relLeft: Number(settled420Rel.toFixed(2)),
          isSwitchingClass: stage.classList.contains('is-switching'),
          dataAttr: stage.getAttribute('data-lang-transition'),
          stageOpacity: Number(Number(getComputedStyle(stage).opacity).toFixed(3)),
          heroSub: (document.querySelector('#profile h1')?.nextElementSibling?.textContent || '').trim(),
          zeroDomRemount:
            document.querySelector('#profile a[download]') === heroCvNodeBefore &&
            document.querySelector('header a[download]') === headerCvNodeBefore,
        }
        return { startRel: Number(startRel.toFixed(2)), mid35, settled420 }
      }

      const viToEn = await runSwitch('en')
      const enToVi = await runSwitch('vi')
      const viToEnFinal = await runSwitch('en')
      return { viToEn, enToVi, viToEnFinal }
    })

    for (const [dir, res] of [
      ['VI -> EN', langTransitionProof.viToEn],
      ['EN -> VI', langTransitionProof.enToVi],
    ]) {
      assert(
        res.mid35.glowing === 'true' && res.mid35.deltaPx > 1.2,
        `Gate 4 (${dir}): Expected #language-pill droplet glowing & gliding at t=35ms, got ${JSON.stringify(res.mid35)}`,
      )
      assert(
        res.mid35.isSwitchingClass === true && res.mid35.stageOpacity < 0.85,
        `Gate 4 (${dir}): Expected .lang-transition-stage.is-switching with opacity < 0.85 at t=35ms, got ${JSON.stringify(res.mid35)}`,
      )
      assert(
        res.settled420.isSwitchingClass === false &&
          res.settled420.stageOpacity === 1 &&
          res.settled420.zeroDomRemount === true,
        `Gate 4 (${dir}): Expected settled opacity === 1 & zero DOM remount at t=420ms, got ${JSON.stringify(res.settled420)}`,
      )
    }
    assert(
      langTransitionProof.viToEn.settled420.docLang === 'en' &&
        langTransitionProof.enToVi.settled420.docLang === 'vi',
      'Gate 4: Document lang did not update cleanly across VI <-> EN!',
    )
    report.gate4LanguageTransition = {
      viToEn: langTransitionProof.viToEn,
      enToVi: langTransitionProof.enToVi,
    }
    console.log('[OK] Gate 4 Silky Zero-Jank VI <-> EN Language Transition verified:', report.gate4LanguageTransition)

    // Switch Desktop 1680x940 to Light Mode (already EN from viToEnFinal) & capture top + scrolled
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(550)
    await auditContentAndImages(deskPage, 'Desktop 1680x940 Light EN')

    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(550)
    report.screenshots.desktopTopLight = path.join(SCREENSHOT_DIR, 'desktop-top-light.png')
    await deskPage.screenshot({ path: report.screenshots.desktopTopLight, fullPage: false })

    await scrollToInstant(deskPage, '#projects', 72)
    await deskPage.waitForTimeout(480)
    report.screenshots.desktopScrolledLight = path.join(SCREENSHOT_DIR, 'desktop-scrolled-light.png')
    await deskPage.screenshot({ path: report.screenshots.desktopScrolledLight, fullPage: false })
    await deskCtx.close()

    // Dedicated 3x DPR Zoom Capture of the 3D Liquid Glass Profile Icon
    const zoomCtx = await browser.newContext({
      viewport: { width: 1680, height: 940 },
      deviceScaleFactor: 4,
    })
    const zoomPage = await zoomCtx.newPage()
    await zoomPage.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await zoomPage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await zoomPage.evaluate(() => document.fonts.ready)
    await zoomPage.evaluate(() => window.scrollTo({ top: 120, behavior: 'instant' }))
    await zoomPage.waitForTimeout(520)
    const orbBox = await zoomPage.evaluate(() => {
      const orb = document.querySelector('[data-testid="header-profile-orb"]')
      const r = orb.getBoundingClientRect()
      return {
        x: Math.max(0, r.left - 14),
        y: Math.max(0, r.top - 12),
        width: 248,
        height: 60,
      }
    })
    report.screenshots.profileIconZoom3x = path.join(SCREENSHOT_DIR, 'profile-icon-zoom-3x.png')
    await zoomPage.screenshot({
      path: report.screenshots.profileIconZoom3x,
      clip: orbBox,
    })
    await zoomCtx.close()
    console.log('[OK] Captured 4x-DPR closeup profile-icon-zoom-3x.png')

    /* ========================================================================
       MOBILE 390x844 (iPhone, 3x DPR, isMobile, hasTouch) — Gate 1B (Mobile 60fps) + Gate 5
       ======================================================================== */
    const mob390Ctx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    })
    const mob390Page = await mob390Ctx.newPage()
    mob390Page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[390] ${m.text()}`))
    mob390Page.on('pageerror', (e) => pageErrors.push(`[390] ${e.message}`))

    await mob390Page.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await mob390Page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await mob390Page.evaluate(() => document.fonts.ready)

    report.gate5MobileFit.mobile390DarkVi = await auditMobileLayout(
      mob390Page,
      'Mobile 390x844 Dark VI (3x DPR)',
    )

    // Gate 1B: Mobile 390x844 @ 3x DPR Live Scroll FPS
    report.gate1ScrollFps.mobile390Dpr3 = await measureLiveScrollFps(
      mob390Page,
      'Mobile 390x844 @ 3x DPR Live Scroll',
    )
    console.log('[OK] Gate 1B Mobile 390x844 @ 3x DPR Scroll FPS:', report.gate1ScrollFps.mobile390Dpr3)

    // Switch Mobile 390x844 to Light + EN, audit & capture screenshots
    await mob390Page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mob390Page.waitForTimeout(250)
    await mob390Page.getByRole('button', { name: 'EN', exact: true }).click()
    await mob390Page.getByTestId('theme-toggle').click()
    await mob390Page.waitForTimeout(550)

    report.gate5MobileFit.mobile390LightEn = await auditMobileLayout(
      mob390Page,
      'Mobile 390x844 Light EN (3x DPR)',
    )

    await mob390Page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mob390Page.waitForTimeout(450)
    report.screenshots.mobile390LightHero = path.join(SCREENSHOT_DIR, 'mobile-390-light-hero.png')
    await mob390Page.screenshot({ path: report.screenshots.mobile390LightHero, fullPage: false })

    await scrollToInstant(mob390Page, '#skills', 68)
    report.screenshots.mobile390LightSkills = path.join(SCREENSHOT_DIR, 'mobile-390-light-skills.png')
    await mob390Page.screenshot({ path: report.screenshots.mobile390LightSkills, fullPage: false })

    await scrollToInstant(mob390Page, '#contact', 68)
    report.screenshots.mobile390LightContact = path.join(SCREENSHOT_DIR, 'mobile-390-light-contact.png')
    await mob390Page.screenshot({ path: report.screenshots.mobile390LightContact, fullPage: false })
    await mob390Ctx.close()
    console.log('[OK] Mobile 390x844 Dark VI & Light EN audited + screenshots saved')

    /* ========================================================================
       MOBILE 360x800 (Small Android, 3x DPR, isMobile, hasTouch) —
       Gate 5 across ALL 6 sections + Menu + CaseStudyModal + ImageLightbox
       ======================================================================== */
    const mob360Ctx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 360, height: 800 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    })
    const mob360Page = await mob360Ctx.newPage()
    mob360Page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[360] ${m.text()}`))
    mob360Page.on('pageerror', (e) => pageErrors.push(`[360] ${e.message}`))

    await mob360Page.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await mob360Page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await mob360Page.evaluate(() => document.fonts.ready)

    report.gate5MobileFit.mobile360DarkVi = await auditMobileLayout(
      mob360Page,
      'Mobile 360x800 Dark VI (3x DPR)',
    )

    // Capture ALL 6 sections on Mobile 360x800 Dark VI
    await mob360Page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mob360Page.waitForTimeout(450)
    report.screenshots.mobile360DarkHero = path.join(SCREENSHOT_DIR, 'mobile-360-dark-hero.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360DarkHero, fullPage: false })

    // Open Mobile Navigation Menu at 360x800, verify fit, capture screenshot, and close
    await mob360Page.locator('button[aria-controls="studio-menu"]').click()
    await mob360Page.locator('#studio-menu').waitFor({ state: 'visible' })
    await mob360Page.waitForTimeout(340)
    const menuCheck = await mob360Page.evaluate(() => {
      const menu = document.getElementById('studio-menu')
      const closeBtn = document.querySelector('button[aria-controls="studio-menu"]')
      const mr = menu.getBoundingClientRect()
      const br = closeBtn.getBoundingClientRect()
      return {
        menuLeft: Number(mr.left.toFixed(2)),
        menuRight: Number(mr.right.toFixed(2)),
        closeInViewport: br.left >= 0 && br.right <= 360 && br.top >= 0 && br.bottom <= 800,
        scrollWidth: document.documentElement.scrollWidth,
      }
    })
    assert(
      menuCheck.menuLeft >= 0 &&
        menuCheck.menuRight <= 360 &&
        menuCheck.closeInViewport &&
        menuCheck.scrollWidth <= 360,
      `360x800 Mobile Menu overflowed! ${JSON.stringify(menuCheck)}`,
    )
    report.screenshots.mobile360MenuOpen = path.join(SCREENSHOT_DIR, 'mobile-360-menu-open.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360MenuOpen, fullPage: false })
    await mob360Page.locator('button[aria-controls="studio-menu"]').click()
    await mob360Page.locator('#studio-menu').waitFor({ state: 'detached' })
    await mob360Page.waitForTimeout(240)

    // Section 2: Shcare Stage at 360x800 (frame 1-row pill bar + PCB stage + orbs + 5-dot pagination)
    await mob360Page.evaluate(() => {
      const track = document.getElementById('hardware-views')
      if (track) {
        const y = track.getBoundingClientRect().top + window.scrollY - 76
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
    })
    await mob360Page.waitForTimeout(450)
    report.screenshots.mobile360DarkShcare = path.join(SCREENSHOT_DIR, 'mobile-360-dark-shcare.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360DarkShcare, fullPage: false })

    // Test horizontal-only auto-scroll on 1-row mobile #hardware-views pill track without vertical jump
    // (Invoke DOM .click() directly so Playwright's own pre-click scrollIntoViewIfNeeded doesn't scroll windowY)
    const yBeforeTabTap = await mob360Page.evaluate(() => {
      const y = window.scrollY
      document
        .querySelector('#hardware-views [data-droplet-item="shcare-android-ai"]')
        ?.click()
      return y
    })
    await mob360Page.waitForTimeout(450)
    const tabScrollState = await mob360Page.evaluate(() => {
      const track = document.getElementById('hardware-views')
      return { scrollLeft: Math.round(track.scrollLeft), windowY: Math.round(window.scrollY) }
    })
    assert(
      tabScrollState.scrollLeft > 10 && Math.abs(tabScrollState.windowY - Math.round(yBeforeTabTap)) <= 2,
      `Mobile 1-row #hardware-views horizontal auto-scroll failed or janked vertical windowY! before=${yBeforeTabTap}, after=${JSON.stringify(tabScrollState)}`,
    )
    await mob360Page.evaluate(() => {
      document
        .querySelector('#hardware-views [data-droplet-item="shcare-pcb-fab"]')
        ?.click()
    })
    await mob360Page.waitForTimeout(380)

    // Test ImageLightbox at 360x800
    await mob360Page.getByRole('button', { name: 'Phóng to', exact: true }).click()
    await mob360Page.getByTestId('photo-lightbox').waitFor({ state: 'visible' })
    await mob360Page.waitForTimeout(320)
    const lbCloseBtn = mob360Page.getByTestId('photo-lightbox').locator('button').first()
    const lbCheck = await mob360Page.evaluate(() => {
      const modal = document.querySelector('[data-testid="photo-lightbox"]')
      const closeBtn = modal?.querySelector('button[aria-label*="Đóng"], button[aria-label*="Close"]')
      const br = closeBtn ? closeBtn.getBoundingClientRect() : null
      return {
        scrollWidth: document.documentElement.scrollWidth,
        closeVisible: Boolean(br && br.left >= 0 && br.right <= 360 && br.top >= 0 && br.bottom <= 800),
      }
    })
    assert(
      lbCheck.scrollWidth <= 360 && lbCheck.closeVisible,
      `360x800 ImageLightbox overflow or unreachable close button: ${JSON.stringify(lbCheck)}`,
    )
    await mob360Page
      .locator('[data-testid="photo-lightbox"] button[aria-label*="Đóng"]')
      .click()
    await mob360Page.getByTestId('photo-lightbox').waitFor({ state: 'detached' })
    await mob360Page.waitForTimeout(240)
    void lbCloseBtn

    // Test CaseStudyModal at 360x800
    await mob360Page.getByRole('button', { name: /Đọc chi tiết kiến trúc/i }).scrollIntoViewIfNeeded()
    await mob360Page.waitForTimeout(200)
    await mob360Page.getByRole('button', { name: /Đọc chi tiết kiến trúc/i }).click()
    await mob360Page.getByTestId('case-study-modal').waitFor({ state: 'visible' })
    await mob360Page.waitForTimeout(340)
    const csCheck = await mob360Page.evaluate(() => {
      const modal = document.querySelector('[data-testid="case-study-modal"]')
      const closeBtn = modal?.querySelector('button[aria-label*="Đóng"], button[aria-label*="Close"]')
      const br = closeBtn ? closeBtn.getBoundingClientRect() : null
      return {
        scrollWidth: document.documentElement.scrollWidth,
        closeVisible: Boolean(br && br.left >= 0 && br.right <= 360 && br.top >= 0 && br.bottom <= 800),
      }
    })
    assert(
      csCheck.scrollWidth <= 360 && csCheck.closeVisible,
      `360x800 CaseStudyModal overflow or unreachable close button: ${JSON.stringify(csCheck)}`,
    )
    await mob360Page
      .locator('[data-testid="case-study-modal"] button[aria-label*="Đóng"]')
      .first()
      .click()
    await mob360Page.getByTestId('case-study-modal').waitFor({ state: 'detached' })
    await mob360Page.waitForTimeout(240)

    // Section 3: Projects + MazeSolverMicroGrid at 360x800 (capture Maze + uncrushed metadata cards)
    await mob360Page.evaluate(() => {
      const orb = document.querySelector('[data-testid="maze-robot-orb"]')
      const card = orb?.closest('article')
      if (card) {
        const y = card.getBoundingClientRect().top + window.scrollY - 76
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
    })
    await mob360Page.waitForTimeout(450)
    report.screenshots.mobile360DarkProjects = path.join(SCREENSHOT_DIR, 'mobile-360-dark-projects.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360DarkProjects, fullPage: false })

    // Section 4: Internship at 360x800
    await scrollToInstant(mob360Page, '#internship', 68)
    report.screenshots.mobile360DarkInternship = path.join(SCREENSHOT_DIR, 'mobile-360-dark-internship.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360DarkInternship, fullPage: false })

    // Section 5: Skills at 360x800
    await scrollToInstant(mob360Page, '#skills', 68)
    report.screenshots.mobile360DarkSkills = path.join(SCREENSHOT_DIR, 'mobile-360-dark-skills.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360DarkSkills, fullPage: false })

    // Section 6: Contact at 360x800
    await scrollToInstant(mob360Page, '#contact', 68)
    report.screenshots.mobile360DarkContact = path.join(SCREENSHOT_DIR, 'mobile-360-dark-contact.png')
    await mob360Page.screenshot({ path: report.screenshots.mobile360DarkContact, fullPage: false })

    // Also audit Mobile 360x800 in Light + EN!
    await mob360Page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mob360Page.waitForTimeout(220)
    await mob360Page.getByRole('button', { name: 'EN', exact: true }).click()
    await mob360Page.getByTestId('theme-toggle').click()
    await mob360Page.waitForTimeout(550)
    report.gate5MobileFit.mobile360LightEn = await auditMobileLayout(
      mob360Page,
      'Mobile 360x800 Light EN (3x DPR)',
    )
    report.gate5MobileFit.modals360Verified = {
      mobileMenu: menuCheck,
      imageLightbox: lbCheck,
      caseStudyModal: csCheck,
      horizontalTrackScroll: tabScrollState,
    }
    await mob360Ctx.close()
    console.log('[OK] Mobile 360x800 Dark VI & Light EN + Menu + Lightbox + CaseStudyModal verified!')

    assert(consoleErrors.length === 0, `Console errors: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors: ${JSON.stringify(pageErrors)}`)

    report.gate6ZeroRegressions = {
      consoleErrors: 0,
      pageErrors: 0,
      harvardCount: 0,
      gpaCount: 0,
      emojiCount: 0,
      imagesLoaded: `${deskContent.imgCount}/${deskContent.imgCount}`,
      hoverIsolationDeltaPx: hoverDeltaPx,
    }

    const reportPath = path.join(SCREENSHOT_DIR, 'qa_v7_report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8')
    console.log('\n=== ALL SPRINT V7 60FPS DESKTOP + 360/390 MOBILE QA GATES PASSED ===')
    console.log(`Report saved to: ${reportPath}`)
  } finally {
    if (browser) await browser.close()
    if (srv.pid) {
      try {
        execSync(`taskkill /PID ${srv.pid} /T /F`, { stdio: 'ignore' })
      } catch {
        // ignore if already exited
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
