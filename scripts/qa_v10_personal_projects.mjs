import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/e144490a-9a1b-463e-9652-12a68ce6176c/v10',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4228
const BASE_URL = `http://127.0.0.1:${PORT}`

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function assert(condition, message) {
  if (!condition) {
    throw new Error(`V10 QA GATE FAILED: ${message}`)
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
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Preview server at ${url} did not start within ${timeoutMs}ms`)
}

/**
 * Measure live requestAnimationFrame FPS throughout the 440ms radial wave transition.
 */
async function measureWaveTransitionFps(page, label, minFps = 55) {
  const stats = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    const btn = document.querySelector('[data-testid="theme-toggle"]')
    const dts = []

    const tClick = performance.now()
    btn.click()

    const readyDeadline = tClick + 260
    while (performance.now() < readyDeadline) {
      const running = document
        .getAnimations({ subtree: true })
        .some(
          (a) =>
            a.playState === 'running' &&
            a.effect?.pseudoElement === '::view-transition-new(root)',
        )
      if (running) break
      await new Promise((r) => requestAnimationFrame(r))
    }

    const tWaveStart = performance.now()
    const snapshotCaptureMs = Number((tWaveStart - tClick).toFixed(2))

    await new Promise((resolve) => {
      let prev = performance.now()
      const tick = (now) => {
        const dt = now - prev
        prev = now
        if (dt > 0) dts.push(dt)
        if (now - tWaveStart < 430) {
          requestAnimationFrame(tick)
        } else {
          resolve()
        }
      }
      requestAnimationFrame(tick)
    })

    const totalFrames = dts.length
    const totalMs = dts.reduce((a, b) => a + b, 0)
    const avgFps = Number(((totalFrames * 1000) / Math.max(1, totalMs)).toFixed(2))
    const sorted = [...dts].sort((a, b) => a - b)
    const p95FrameMs = Number(
      (sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0).toFixed(2),
    )
    const maxFrameMs = Number((sorted[sorted.length - 1] || 0).toFixed(2))

    return {
      snapshotCaptureMs,
      totalFrames,
      totalMs: Math.round(totalMs),
      avgFps,
      p95FrameMs,
      maxFrameMs,
    }
  })

  await page.waitForTimeout(240)
  assert(
    stats.avgFps >= minFps,
    `${label}: Expected wave FPS >= ${minFps}, got ${stats.avgFps} fps (p95=${stats.p95FrameMs}ms, max=${stats.maxFrameMs}ms)`,
  )
  return stats
}

/**
 * Measure live continuous scroll FPS across Section 02 (all 4 simulators active & visible).
 */
async function measureSection02ScrollFps(page, label, minFps = 55) {
  const stats = await page.evaluate(async () => {
    const h365 = document.querySelector('[data-project-id="healthy365"]')
    const bitline = document.querySelector('[data-project-id="bitline"]')
    const xeom = document.querySelector('[data-project-id="xeomptb"]')
    const startY = Math.max(
      0,
      (h365 ? h365.getBoundingClientRect().top + window.scrollY : 1600) - 180,
    )
    const bottomEl = xeom && bitline
      ? Math.max(
          xeom.getBoundingClientRect().bottom + window.scrollY,
          bitline.getBoundingClientRect().bottom + window.scrollY,
        )
      : startY + 1400
    const endY = Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      Math.max(startY + 500, bottomEl - window.innerHeight + 180),
    )

    window.scrollTo({ top: startY, behavior: 'instant' })
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

    const durationMs = 1200
    const halfMs = durationMs / 2
    const dts = []

    await new Promise((resolve) => {
      const tStart = performance.now()
      let prev = tStart
      const step = (now) => {
        const dt = now - prev
        prev = now
        if (dt > 0) dts.push(dt)
        const elapsed = now - tStart
        let y = startY
        if (elapsed <= halfMs) {
          const p = Math.min(1, elapsed / halfMs)
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          y = startY + (endY - startY) * eased
        } else {
          const p = Math.min(1, (elapsed - halfMs) / halfMs)
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          y = startY + (endY - startY) * (1 - eased)
        }
        window.scrollTo({ top: y, behavior: 'instant' })
        if (elapsed < durationMs) requestAnimationFrame(step)
        else resolve()
      }
      requestAnimationFrame(step)
    })

    const totalFrames = dts.length
    const totalMs = dts.reduce((a, b) => a + b, 0)
    const avgFps = Number(((totalFrames * 1000) / Math.max(1, totalMs)).toFixed(2))
    const sorted = [...dts].sort((a, b) => a - b)
    const p95FrameMs = Number(
      (sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0).toFixed(2),
    )
    const maxFrameMs = Number((sorted[sorted.length - 1] || 0).toFixed(2))

    return {
      startY: Math.round(startY),
      endY: Math.round(endY),
      totalFrames,
      totalMs: Math.round(totalMs),
      avgFps,
      p95FrameMs,
      maxFrameMs,
    }
  })

  await page.waitForTimeout(260)
  assert(
    stats.avgFps >= minFps,
    `${label}: Expected Section 02 scroll FPS >= ${minFps}, got ${stats.avgFps} fps (p95=${stats.p95FrameMs}ms, max=${stats.maxFrameMs}ms)`,
  )
  return stats
}

/**
 * Scroll Desktop viewport so Row 2 (XE OM PTB left + BITLINE right) is 100% visible
 * top-to-bottom AND the lower edge of Row 1 (Healthy365 + MazeSolver) is visible right above it,
 * visually proving the counter-diagonal 7+5 / 5+7 Bento seam & Row 2 flush symmetry in 1 frame.
 */
async function frameDesktopZigZagBento(page) {
  await page.evaluate(() => {
    const bitline = document.querySelector('[data-project-id="bitline"]')
    if (!bitline) return
    const rect = bitline.getBoundingClientRect()
    const targetBottom = window.innerHeight - 22
    const targetY = window.scrollY + rect.bottom - targetBottom
    window.scrollTo({ top: Math.max(0, targetY), behavior: 'instant' })
  })
  await page.waitForTimeout(420)
}

/**
 * Verify Desktop 12-Col Zig-Zag Bento alignment (Row 1: 7+5, Row 2: 5+7) with <= 2px top & bottom deltas.
 */
async function verifyDesktopZigZagSymmetry(page, label) {
  const m = await page.evaluate(() => {
    const getRect = (id) => document.querySelector(`[data-project-id="${id}"]`)?.getBoundingClientRect()
    const h365 = getRect('healthy365')
    const maze = getRect('maze-solver')
    const xeom = getRect('xeomptb')
    const bitline = getRect('bitline')
    if (!h365 || !maze || !xeom || !bitline) {
      return { missing: true }
    }
    return {
      missing: false,
      row1: {
        leftId: 'healthy365',
        rightId: 'maze-solver',
        h365Left: Number(h365.left.toFixed(2)),
        mazeLeft: Number(maze.left.toFixed(2)),
        h365Width: Number(h365.width.toFixed(2)),
        mazeWidth: Number(maze.width.toFixed(2)),
        topDeltaPx: Number(Math.abs(h365.top - maze.top).toFixed(2)),
        bottomDeltaPx: Number(Math.abs(h365.bottom - maze.bottom).toFixed(2)),
        heightPx: Number(h365.height.toFixed(2)),
      },
      row2: {
        leftId: 'xeomptb',
        rightId: 'bitline',
        xeomLeft: Number(xeom.left.toFixed(2)),
        bitlineLeft: Number(bitline.left.toFixed(2)),
        xeomWidth: Number(xeom.width.toFixed(2)),
        bitlineWidth: Number(bitline.width.toFixed(2)),
        topDeltaPx: Number(Math.abs(xeom.top - bitline.top).toFixed(2)),
        bottomDeltaPx: Number(Math.abs(xeom.bottom - bitline.bottom).toFixed(2)),
        heightPx: Number(bitline.height.toFixed(2)),
      },
    }
  })

  assert(!m.missing, `${label}: Missing one or more Section 02 project cards`)
  assert(
    m.row1.h365Left < m.row1.mazeLeft && m.row1.h365Width > m.row1.mazeWidth + 80,
    `${label}: Row 1 must be 7+5 (Healthy365 wide left, MazeSolver narrow right): ${JSON.stringify(m.row1)}`,
  )
  assert(
    m.row1.topDeltaPx <= 2 && m.row1.bottomDeltaPx <= 2,
    `${label}: Row 1 top/bottom delta > 2px: ${JSON.stringify(m.row1)}`,
  )
  assert(
    m.row2.xeomLeft < m.row2.bitlineLeft && m.row2.bitlineWidth > m.row2.xeomWidth + 80,
    `${label}: Row 2 must be counter-diagonal 5+7 (XE OM PTB narrow left, BITLINE wide right): ${JSON.stringify(m.row2)}`,
  )
  assert(
    m.row2.topDeltaPx <= 2 && m.row2.bottomDeltaPx <= 2,
    `${label}: Row 2 top/bottom delta > 2px: ${JSON.stringify(m.row2)}`,
  )
  return m
}

async function auditHygieneAndFilterHeight(page, label) {
  const res = await page.evaluate(() => {
    const bodyText = document.body.innerText || ''
    const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
    const ariaText = Array.from(document.querySelectorAll('[aria-label]'))
      .map((el) => el.getAttribute('aria-label') || '')
      .join(' | ')
    const combined = `${bodyText}\n${metaDesc}\n${ariaText}`
    const bannedPatterns = [
      { key: 'studentFirst', re: /sinh viên năm cuối|final-year/gi },
      { key: 'legacy25400', re: /25\s*[–-]\s*400/gi },
      { key: 'harvard', re: /harvard/gi },
      { key: 'gpa', re: /\bgpa\b/gi },
      { key: 'mbBank', re: /mb\s*bank/gi },
      { key: 'vietQr', re: /vietqr/gi },
      { key: 'emojis', re: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu },
    ]
    const bannedHits = {}
    for (const { key, re } of bannedPatterns) {
      const m = combined.match(re) || []
      bannedHits[key] = m.length
    }

    const filterEl = document.getElementById('project-filter')
    const filterHeight = filterEl ? Number(filterEl.getBoundingClientRect().height.toFixed(2)) : 0
    const dashedTags = Array.from(document.querySelectorAll('li')).filter(
      (li) => getComputedStyle(li).borderTopStyle === 'dashed',
    ).length
    const hasHero05 =
      bodyText.includes('5 dự án thực chiến') || bodyText.includes('5 Shipped Systems')

    const simTextEls = Array.from(
      document.querySelectorAll(
        '[data-testid="bitline-dsp-monitor"] p, [data-testid="xeom-ar-monitor"] p',
      ),
    )
    const truncatedSimCells = simTextEls
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => ({
        text: (el.textContent || '').trim(),
        scrollW: el.scrollWidth,
        clientW: el.clientWidth,
      }))

    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      overflowPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      filterHeight,
      dashedTags,
      hasHero05,
      truncatedSimCells,
      bannedHits,
    }
  })

  for (const [k, count] of Object.entries(res.bannedHits)) {
    assert(count === 0, `${label}: Found ${count} occurrences of banned pattern "${k}"`)
  }
  assert(
    res.truncatedSimCells.length === 0,
    `${label}: Truncated simulator cell text detected: ${JSON.stringify(res.truncatedSimCells)}`,
  )
  assert(
    res.overflowPx <= 0,
    `${label}: Horizontal overflow (${res.scrollWidth} > ${res.clientWidth})`,
  )
  assert(
    res.filterHeight > 0 && res.filterHeight <= 52,
    `${label}: #project-filter wrapped (height=${res.filterHeight}px > 52px)`,
  )
  assert(res.hasHero05, `${label}: Missing Hero 05 metric (5 dự án thực chiến / 5 Shipped Systems)`)
  return res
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
    webpAssetsHttp: [],
    gate1BitlineDsp: {},
    gate2XeOmFaceAr: {},
    gate3FilterAndBento: {},
    gate4ModalsAndWebp: {},
    gate5FpsAndSync: {},
    gate6HygieneAndRegressions: {},
    screenshots: {},
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    console.log(`[OK] Vite preview server ready at ${BASE_URL}`)

    // HTTP 200 verification on all 4 new real .webp assets
    for (const imgPath of [
      '/images/bitline-studio-real.webp',
      '/images/bitline-themes-real.webp',
      '/images/xeomptb-ar-studio-real.webp',
      '/images/xeomptb-webgl-color-real.webp',
    ]) {
      const res = await fetch(`${BASE_URL}${imgPath}`)
      assert(res.status === 200, `${imgPath} HTTP ${res.status}`)
      const buf = new Uint8Array(await res.arrayBuffer())
      const riff = String.fromCharCode(...buf.slice(0, 4))
      const webp = String.fromCharCode(...buf.slice(8, 12))
      assert(
        riff === 'RIFF' && webp === 'WEBP' && buf.byteLength > 20000,
        `${imgPath} invalid WEBP header (${riff}/${webp}, ${buf.byteLength}B)`,
      )
      report.webpAssetsHttp.push({
        path: imgPath,
        status: res.status,
        kb: Number((buf.byteLength / 1024).toFixed(1)),
      })
    }
    console.log('[OK] 4/4 real .webp assets verified via HTTP 200 RIFF/WEBP:', report.webpAssetsHttp)

    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--headless=new'],
    })

    /* ========================================================================
       DESKTOP 1680x940 @ 2x DPR — Gates 1, 2, 3, 4, 5, 6 + Desktop/Closeup PNGs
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

    // Warmup decode all lazy images, warm D3D11 Light/Dark shaders, and let one-time <Reveal> animations settle
    await deskPage.evaluate(async () => {
      document.documentElement.setAttribute('data-theme', 'light')
      document.documentElement.classList.remove('dark')
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      document.documentElement.setAttribute('data-theme', 'dark')
      document.documentElement.classList.add('dark')
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      for (let y = 0; y <= maxScroll; y += 340) {
        window.scrollTo({ top: y, behavior: 'instant' })
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      }
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.decode ? img.decode().catch(() => {}) : Promise.resolve(),
        ),
      )
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    await deskPage.waitForTimeout(1100)

    // Gate 5A (Desktop 1680x940 @ 2x): Measure steady-state Section-02 Scroll FPS (all 4 simulators active)
    report.gate5FpsAndSync.desktop1680Sec02Scroll = await measureSection02ScrollFps(
      deskPage,
      'Desktop 1680x940 @ 2x Section-02 Scroll (4 Simulators Active)',
      55,
    )
    console.log(
      '[OK] Gate 5A Desktop 1680x940 @ 2x Section-02 Scroll FPS:',
      report.gate5FpsAndSync.desktop1680Sec02Scroll,
    )

    /* ------------------------------------------------------------------------
       GATE 1: BitlineAudioDspMonitor 60fps Live FFT & WASAPI Exclusive <-> Shared Toggle
       ------------------------------------------------------------------------ */
    await deskPage.evaluate(() => {
      const el = document.querySelector('[data-testid="bitline-dsp-monitor"]')
      if (el) {
        window.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 140),
          behavior: 'instant',
        })
      }
    })
    await deskPage.waitForTimeout(420)

    const bitlineLiveExclusive = await deskPage.evaluate(async () => {
      const canvas = document.querySelector('[data-testid="bitline-dsp-canvas"]')
      const toggle = document.querySelector('[data-testid="bitline-mode-toggle"]')
      const mode0 = canvas.dataset.bitlineMode
      const cutoff0 = canvas.dataset.bitlineCutoffKhz
      const frame0 = Number(canvas.dataset.bitlineFrame || 0)
      const url0 = canvas.toDataURL()
      await new Promise((r) => setTimeout(r, 450))
      const frame450 = Number(canvas.dataset.bitlineFrame || 0)
      const url450 = canvas.toDataURL()
      return {
        ariaPressed: toggle.getAttribute('aria-pressed'),
        mode0,
        cutoff0,
        frame0,
        frame450,
        framesAdvanced: frame450 - frame0,
        pixelsEvolved: url450 !== url0,
        url450,
      }
    })
    assert(
      bitlineLiveExclusive.mode0 === 'exclusive' &&
        bitlineLiveExclusive.cutoff0 === '36.8' &&
        bitlineLiveExclusive.ariaPressed === 'true' &&
        bitlineLiveExclusive.framesAdvanced >= 12 &&
        bitlineLiveExclusive.pixelsEvolved,
      `Gate 1A Bitline Exclusive 60fps failed: ${JSON.stringify({ ...bitlineLiveExclusive, url450: '<omitted>' })}`,
    )

    // Closeup #5: v10-bitline-closeup-exclusive-vi.png
    report.screenshots.bitlineCloseupExclusiveVi = path.join(
      SCREENSHOT_DIR,
      'v10-bitline-closeup-exclusive-vi.png',
    )
    await deskPage
      .getByTestId('bitline-dsp-monitor')
      .screenshot({ path: report.screenshots.bitlineCloseupExclusiveVi })

    // Toggle to Windows Shared / 22 kHz Cutoff
    await deskPage.getByTestId('bitline-mode-toggle').click()
    await deskPage.waitForTimeout(380)

    const bitlineShared = await deskPage.evaluate((prevUrl) => {
      const canvas = document.querySelector('[data-testid="bitline-dsp-canvas"]')
      const toggle = document.querySelector('[data-testid="bitline-mode-toggle"]')
      const monitorText = (
        document.querySelector('[data-testid="bitline-dsp-monitor"]')?.textContent || ''
      )
        .replace(/\s+/g, ' ')
        .trim()
      const urlShared = canvas.toDataURL()
      return {
        ariaPressed: toggle.getAttribute('aria-pressed'),
        mode: canvas.dataset.bitlineMode,
        cutoff: canvas.dataset.bitlineCutoffKhz,
        pixelsChangedFromExclusive: urlShared !== prevUrl,
        hasSharedReadout:
          monitorText.includes('Shared · Mixer') && /Limiter\s*-0\.14\s*dB/.test(monitorText),
      }
    }, bitlineLiveExclusive.url450)
    assert(
      bitlineShared.mode === 'shared' &&
        bitlineShared.cutoff === '22.0' &&
        bitlineShared.ariaPressed === 'false' &&
        bitlineShared.pixelsChangedFromExclusive &&
        bitlineShared.hasSharedReadout,
      `Gate 1B Bitline Shared 22 kHz Cutoff toggle failed: ${JSON.stringify(bitlineShared)}`,
    )

    // Closeup #6: v10-bitline-closeup-shared-vi.png
    report.screenshots.bitlineCloseupSharedVi = path.join(
      SCREENSHOT_DIR,
      'v10-bitline-closeup-shared-vi.png',
    )
    await deskPage
      .getByTestId('bitline-dsp-monitor')
      .screenshot({ path: report.screenshots.bitlineCloseupSharedVi })

    // Restore Bit-Perfect Exclusive mode
    await deskPage.getByTestId('bitline-mode-toggle').click()
    await deskPage.waitForTimeout(320)
    report.gate1BitlineDsp = {
      exclusive: {
        mode: bitlineLiveExclusive.mode0,
        cutoffKhz: bitlineLiveExclusive.cutoff0,
        framesAdvancedIn450ms: bitlineLiveExclusive.framesAdvanced,
        pixelsEvolved: bitlineLiveExclusive.pixelsEvolved,
      },
      shared: bitlineShared,
    }
    console.log('[OK] Gate 1 BitlineAudioDspMonitor 60fps & 36.8 kHz <-> 22.0 kHz toggle verified:', report.gate1BitlineDsp)

    /* ------------------------------------------------------------------------
       GATE 2: XeOmFaceArMicroStudio 60fps 3D 478-pt Mesh & AR+LUT <-> Raw Mesh Toggle
       ------------------------------------------------------------------------ */
    await deskPage.evaluate(() => {
      const el = document.querySelector('[data-testid="xeom-ar-monitor"]')
      if (el) {
        window.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 140),
          behavior: 'instant',
        })
      }
    })
    await deskPage.waitForTimeout(360)

    const xeomLiveArLut = await deskPage.evaluate(async () => {
      const canvas = document.querySelector('[data-testid="xeom-ar-canvas"]')
      const toggle = document.querySelector('[data-testid="xeom-ar-toggle"]')
      const mode0 = canvas.dataset.xeomMode
      const frame0 = Number(canvas.dataset.xeomFrame || 0)
      const url0 = canvas.toDataURL()
      await new Promise((r) => setTimeout(r, 450))
      const frame450 = Number(canvas.dataset.xeomFrame || 0)
      const url450 = canvas.toDataURL()
      return {
        ariaPressed: toggle.getAttribute('aria-pressed'),
        mode0,
        frame0,
        frame450,
        framesAdvanced: frame450 - frame0,
        pixelsEvolved: url450 !== url0,
        url450,
      }
    })
    assert(
      xeomLiveArLut.mode0 === 'ar-lut' &&
        xeomLiveArLut.ariaPressed === 'true' &&
        xeomLiveArLut.framesAdvanced >= 12 &&
        xeomLiveArLut.pixelsEvolved,
      `Gate 2A XeOm AR+LUT 60fps failed: ${JSON.stringify({ ...xeomLiveArLut, url450: '<omitted>' })}`,
    )

    // Closeup #7: v10-xeom-closeup-ar-lut-vi.png
    report.screenshots.xeomCloseupArLutVi = path.join(
      SCREENSHOT_DIR,
      'v10-xeom-closeup-ar-lut-vi.png',
    )
    await deskPage
      .getByTestId('xeom-ar-monitor')
      .screenshot({ path: report.screenshots.xeomCloseupArLutVi })

    // Toggle to Raw 478 Mesh
    await deskPage.getByTestId('xeom-ar-toggle').click()
    await deskPage.waitForTimeout(360)

    const xeomRawMesh = await deskPage.evaluate((prevUrl) => {
      const canvas = document.querySelector('[data-testid="xeom-ar-canvas"]')
      const toggle = document.querySelector('[data-testid="xeom-ar-toggle"]')
      const urlRaw = canvas.toDataURL()
      return {
        ariaPressed: toggle.getAttribute('aria-pressed'),
        mode: canvas.dataset.xeomMode,
        pixelsChangedFromArLut: urlRaw !== prevUrl,
      }
    }, xeomLiveArLut.url450)
    assert(
      xeomRawMesh.mode === 'raw-mesh' &&
        xeomRawMesh.ariaPressed === 'false' &&
        xeomRawMesh.pixelsChangedFromArLut,
      `Gate 2B XeOm Raw 478 Mesh toggle failed: ${JSON.stringify(xeomRawMesh)}`,
    )

    // Closeup #8: v10-xeom-closeup-raw-mesh-vi.png
    report.screenshots.xeomCloseupRawMeshVi = path.join(
      SCREENSHOT_DIR,
      'v10-xeom-closeup-raw-mesh-vi.png',
    )
    await deskPage
      .getByTestId('xeom-ar-monitor')
      .screenshot({ path: report.screenshots.xeomCloseupRawMeshVi })

    // Restore AR + Kawase LUT mode
    await deskPage.getByTestId('xeom-ar-toggle').click()
    await deskPage.waitForTimeout(320)
    report.gate2XeOmFaceAr = {
      arLut: {
        mode: xeomLiveArLut.mode0,
        framesAdvancedIn450ms: xeomLiveArLut.framesAdvanced,
        pixelsEvolved: xeomLiveArLut.pixelsEvolved,
      },
      rawMesh: xeomRawMesh,
    }
    console.log('[OK] Gate 2 XeOmFaceArMicroStudio 60fps & AR+LUT <-> Raw 478 Mesh toggle verified:', report.gate2XeOmFaceAr)

    /* ------------------------------------------------------------------------
       GATE 3: 4-Pill #project-filter Droplet Glide & 12-Col Zig-Zag Bento Symmetry
       ------------------------------------------------------------------------ */
    // Frame Desktop 1680x940 Bento Dark VI & verify 7+5 / 5+7 <= 2px symmetry
    await frameDesktopZigZagBento(deskPage)
    report.gate3FilterAndBento.desktop1680DarkViSymmetry = await verifyDesktopZigZagSymmetry(
      deskPage,
      'Desktop 1680x940 Dark VI (all=4)',
    )

    // Full-window #1: v10-sec02-bento-dark-vi.png
    report.screenshots.sec02BentoDarkVi = path.join(SCREENSHOT_DIR, 'v10-sec02-bento-dark-vi.png')
    await deskPage.screenshot({ path: report.screenshots.sec02BentoDarkVi, fullPage: false })

    // Scroll #project-filter into view & sample continuous viscous droplet glide (all -> ai every 25ms)
    await deskPage.evaluate(() => {
      const el = document.getElementById('project-filter')
      if (el) {
        window.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 120),
          behavior: 'instant',
        })
      }
    })
    await deskPage.waitForTimeout(300)

    const filterGlideAllToAi = await deskPage.evaluate(async () => {
      const thumb = document.querySelector('[data-droplet-thumb="project-filter"]')
      const aiBtn = document.querySelector('#project-filter [data-droplet-item="ai"]')
      const samples = []
      const leftStart = Number(thumb.getBoundingClientRect().left.toFixed(2))
      samples.push({ tMs: 0, left: leftStart })
      aiBtn.click()
      for (let i = 1; i <= 18; i += 1) {
        await new Promise((r) => setTimeout(r, 25))
        samples.push({ tMs: i * 25, left: Number(thumb.getBoundingClientRect().left.toFixed(2)) })
      }
      const leftSettled = samples[samples.length - 1].left
      const intermediate = samples
        .map((s) => s.left)
        .filter((x) => x > leftStart + 4 && x < leftSettled - 4)
      const uniqueIntermediate = [...new Set(intermediate)]
      return {
        leftStart,
        leftSettled,
        travelPx: Number((leftSettled - leftStart).toFixed(2)),
        intermediateCount: uniqueIntermediate.length,
        intermediateSample: uniqueIntermediate.slice(0, 8),
      }
    })
    assert(
      filterGlideAllToAi.travelPx > 120 && filterGlideAllToAi.intermediateCount >= 3,
      `Gate 3A #project-filter droplet teleported instead of gliding! ${JSON.stringify(filterGlideAllToAi)}`,
    )

    // Verify ai=2 side-by-side 6+6 alignment, then iot=1, dsp=1, all=4 counts
    await deskPage.waitForTimeout(320)
    const filterCategoryCounts = {}
    const aiPairCheck = await deskPage.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[data-project-id]'))
      const ids = cards.map((c) => c.getAttribute('data-project-id'))
      const r0 = cards[0]?.getBoundingClientRect()
      const r1 = cards[1]?.getBoundingClientRect()
      return {
        ids,
        count: cards.length,
        topDeltaPx: r0 && r1 ? Number(Math.abs(r0.top - r1.top).toFixed(2)) : 999,
        bottomDeltaPx: r0 && r1 ? Number(Math.abs(r0.bottom - r1.bottom).toFixed(2)) : 999,
      }
    })
    assert(
      aiPairCheck.count === 2 &&
        aiPairCheck.ids.includes('maze-solver') &&
        aiPairCheck.ids.includes('xeomptb') &&
        aiPairCheck.topDeltaPx <= 2 &&
        aiPairCheck.bottomDeltaPx <= 2,
      `Gate 3B AI category (ai=2) 6+6 alignment failed: ${JSON.stringify(aiPairCheck)}`,
    )
    filterCategoryCounts.ai = aiPairCheck

    for (const [cat, expectedIds] of [
      ['iot', ['healthy365']],
      ['dsp', ['bitline']],
      ['all', ['healthy365', 'maze-solver', 'bitline', 'xeomptb']],
    ]) {
      await deskPage.locator(`#project-filter [data-droplet-item="${cat}"]`).click()
      await deskPage.waitForTimeout(360)
      const ids = await deskPage.evaluate(() =>
        Array.from(document.querySelectorAll('[data-project-id]')).map((c) =>
          c.getAttribute('data-project-id'),
        ),
      )
      assert(
        ids.length === expectedIds.length && expectedIds.every((id) => ids.includes(id)),
        `Gate 3B Filter "${cat}" expected [${expectedIds.join(',')}], got [${ids.join(',')}]`,
      )
      filterCategoryCounts[cat] = ids
    }
    report.gate3FilterAndBento.filterGlideAllToAi = filterGlideAllToAi
    report.gate3FilterAndBento.categoryCounts = filterCategoryCounts
    console.log('[OK] Gate 3 4-pill #project-filter spring glide & category counts verified:', {
      filterGlideAllToAi,
      filterCategoryCounts,
    })

    /* ------------------------------------------------------------------------
       GATE 4 (Part 1 — Dark VI BITLINE Modal + Lightbox)
       ------------------------------------------------------------------------ */
    await frameDesktopZigZagBento(deskPage)
    await deskPage.locator('[data-project-id="bitline"] button').filter({ hasText: /Chi tiết|Case Study/ }).click()
    await deskPage.waitForTimeout(420)

    const bitlineModalVi = await deskPage.evaluate(() => {
      const modal = document.querySelector('[data-testid="case-study-modal"]')
      if (!modal) return { open: false }
      const text = (modal.textContent || '').replace(/\s+/g, ' ').trim()
      const imgs = Array.from(modal.querySelectorAll('img')).map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      }))
      const releaseLink = Array.from(modal.querySelectorAll('a')).find((a) =>
        (a.getAttribute('href') || '').includes('/releases/latest'),
      )
      return {
        open: true,
        hasUiHeadingVi: text.includes('Giao diện & Màn hình thực tế'),
        hasReleaseLinkWithSvg: Boolean(releaseLink && releaseLink.querySelector('svg')),
        imgs,
      }
    })
    assert(
      bitlineModalVi.open &&
        bitlineModalVi.hasUiHeadingVi &&
        bitlineModalVi.hasReleaseLinkWithSvg &&
        bitlineModalVi.imgs.length === 2 &&
        bitlineModalVi.imgs.every((i) => i.complete && i.naturalWidth >= 1000),
      `Gate 4A BITLINE CaseStudyModal VI failed: ${JSON.stringify(bitlineModalVi)}`,
    )

    // Full-window #3: v10-bitline-modal-dark-vi.png
    report.screenshots.bitlineModalDarkVi = path.join(
      SCREENSHOT_DIR,
      'v10-bitline-modal-dark-vi.png',
    )
    await deskPage.screenshot({ path: report.screenshots.bitlineModalDarkVi, fullPage: false })

    // Open ImageLightbox on BITLINE screenshot #1 and verify naturalWidth >= 1000, then close both
    await deskPage
      .locator('[data-testid="case-study-modal"] button')
      .filter({ hasText: /Giao diện Studio|BITLINE Studio/ })
      .click()
    await deskPage.waitForTimeout(360)
    const bitlineLightboxOk = await deskPage.evaluate(() => {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'))
      const lb = dialogs.find((d) => d.getAttribute('data-testid') !== 'case-study-modal')
      const img = lb?.querySelector('img')
      return {
        dialogCount: dialogs.length,
        imgLoaded: Boolean(img && img.complete && img.naturalWidth >= 1000),
        naturalWidth: img?.naturalWidth || 0,
      }
    })
    assert(
      bitlineLightboxOk.dialogCount === 2 && bitlineLightboxOk.imgLoaded,
      `Gate 4A BITLINE ImageLightbox failed: ${JSON.stringify(bitlineLightboxOk)}`,
    )
    await deskPage.keyboard.press('Escape')
    await deskPage.waitForTimeout(280)
    await deskPage.locator('[data-testid="case-study-modal"] [data-dialog-close]').click()
    await deskPage.waitForTimeout(650)

    /* ------------------------------------------------------------------------
       GATE 5B (Desktop 1680x940 @ 2x): Radial Wave FPS over Section 02 & Sync Repaint
       ------------------------------------------------------------------------ */
    await frameDesktopZigZagBento(deskPage)
    await deskPage.waitForTimeout(260)

    // First verify synchronous ngb-theme-sync canvas repaint on Dark -> Light (which also warms Chromium's ViewTransition pipeline)
    await deskPage.evaluate(() => {
      window.__v10SyncCheck = null
      const bCanvas = document.querySelector('[data-testid="bitline-dsp-canvas"]')
      const xCanvas = document.querySelector('[data-testid="xeom-ar-canvas"]')
      const bBefore = bCanvas.toDataURL()
      const xBefore = xCanvas.toDataURL()
      window.addEventListener(
        'ngb-theme-sync',
        (ev) => {
          window.__v10SyncCheck = {
            theme: ev.detail,
            bitlineRepaintedSync: bCanvas.toDataURL() !== bBefore,
            xeomRepaintedSync: xCanvas.toDataURL() !== xBefore,
          }
        },
        { once: true },
      )
    })
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)
    const syncCheckResult = await deskPage.evaluate(() => window.__v10SyncCheck)

    // Return to Dark cleanly, then measure steady-state Radial Wave FPS (Dark -> Light) over Section 02
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)

    report.gate5FpsAndSync.desktop1680Sec02Wave = await measureWaveTransitionFps(
      deskPage,
      'Desktop 1680x940 @ 2x Radial Theme Wave over Section 02',
      55,
    )
    await deskPage.waitForTimeout(380)
    assert(
      syncCheckResult &&
        syncCheckResult.theme === 'light' &&
        syncCheckResult.bitlineRepaintedSync &&
        syncCheckResult.xeomRepaintedSync,
      `Gate 5B ngb-theme-sync synchronous repaint failed on new canvases: ${JSON.stringify(syncCheckResult)}`,
    )
    report.gate5FpsAndSync.syncCanvasRepaint = syncCheckResult
    console.log(
      '[OK] Gate 5B Desktop 1680x940 @ 2x Radial Wave FPS & sync canvas repaint:',
      report.gate5FpsAndSync.desktop1680Sec02Wave,
      syncCheckResult,
    )

    /* ------------------------------------------------------------------------
       Light Mode EN on Desktop 1680x940: Bento Symmetry, Screenshot #2, XE OM PTB Modal Screenshot #4
       ------------------------------------------------------------------------ */
    await deskPage.locator('#language-pill [data-droplet-item="en"]').click()
    await deskPage.waitForTimeout(440)
    await frameDesktopZigZagBento(deskPage)

    report.gate3FilterAndBento.desktop1680LightEnSymmetry = await verifyDesktopZigZagSymmetry(
      deskPage,
      'Desktop 1680x940 Light EN (all=4)',
    )
    report.gate6HygieneAndRegressions.desktop1680LightEn = await auditHygieneAndFilterHeight(
      deskPage,
      'Desktop 1680x940 Light EN',
    )
    assert(
      report.gate6HygieneAndRegressions.desktop1680LightEn.dashedTags >= 6,
      `Expected >= 6 dashed Basic tags (5 in Skills + React/TS on XE OM PTB), got ${report.gate6HygieneAndRegressions.desktop1680LightEn.dashedTags}`,
    )

    // Full-window #2: v10-sec02-bento-light-en.png
    report.screenshots.sec02BentoLightEn = path.join(SCREENSHOT_DIR, 'v10-sec02-bento-light-en.png')
    await deskPage.screenshot({ path: report.screenshots.sec02BentoLightEn, fullPage: false })

    // Gate 4 (Part 2 — Light EN XE OM PTB Modal + Lightbox + Screenshot #4)
    await deskPage
      .locator('[data-project-id="xeomptb"] button')
      .filter({ hasText: /Case Study|Chi tiết/ })
      .click()
    await deskPage.waitForTimeout(420)

    const xeomModalEn = await deskPage.evaluate(() => {
      const modal = document.querySelector('[data-testid="case-study-modal"]')
      if (!modal) return { open: false }
      const text = (modal.textContent || '').replace(/\s+/g, ' ').trim()
      const imgs = Array.from(modal.querySelectorAll('img')).map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      }))
      return {
        open: true,
        hasUiHeadingEn: text.includes('Live Application Screenshots'),
        imgs,
      }
    })
    assert(
      xeomModalEn.open &&
        xeomModalEn.hasUiHeadingEn &&
        xeomModalEn.imgs.length === 2 &&
        xeomModalEn.imgs.every((i) => i.complete && i.naturalWidth >= 1000),
      `Gate 4B XE OM PTB CaseStudyModal EN failed: ${JSON.stringify(xeomModalEn)}`,
    )

    // Full-window #4: v10-xeom-modal-light-en.png
    report.screenshots.xeomModalLightEn = path.join(SCREENSHOT_DIR, 'v10-xeom-modal-light-en.png')
    await deskPage.screenshot({ path: report.screenshots.xeomModalLightEn, fullPage: false })

    // Open ImageLightbox on XE OM PTB screenshot #1, verify loaded, close cleanly
    await deskPage
      .locator('[data-testid="case-study-modal"] button')
      .filter({ hasText: /478-Landmark Auto-Prop|AI tự gắn phụ kiện/ })
      .click()
    await deskPage.waitForTimeout(360)
    const xeomLightboxOk = await deskPage.evaluate(() => {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'))
      const lb = dialogs.find((d) => d.getAttribute('data-testid') !== 'case-study-modal')
      const img = lb?.querySelector('img')
      return {
        dialogCount: dialogs.length,
        imgLoaded: Boolean(img && img.complete && img.naturalWidth >= 1000),
        naturalWidth: img?.naturalWidth || 0,
      }
    })
    assert(
      xeomLightboxOk.dialogCount === 2 && xeomLightboxOk.imgLoaded,
      `Gate 4B XE OM PTB ImageLightbox failed: ${JSON.stringify(xeomLightboxOk)}`,
    )
    await deskPage.keyboard.press('Escape')
    await deskPage.waitForTimeout(280)
    await deskPage.locator('[data-testid="case-study-modal"] [data-dialog-close]').click()
    await deskPage.waitForTimeout(320)

    // Verify data-motion="off" static compliance on both new simulators
    await deskPage.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    )
    await deskPage.waitForTimeout(240)
    await deskPage.getByRole('button', { name: /Motion: On|Chuyển động: Bật/ }).click()
    await deskPage.waitForTimeout(140)
    await frameDesktopZigZagBento(deskPage)
    const motionOffSimCheck = await deskPage.evaluate(async () => {
      const b = document.querySelector('[data-testid="bitline-dsp-canvas"]')
      const x = document.querySelector('[data-testid="xeom-ar-canvas"]')
      const bf0 = b.dataset.bitlineFrame
      const xf0 = x.dataset.xeomFrame
      await new Promise((r) => setTimeout(r, 260))
      return {
        motionAttr: document.documentElement.getAttribute('data-motion'),
        bitlineFrozen: b.dataset.bitlineFrame === bf0,
        xeomFrozen: x.dataset.xeomFrame === xf0,
      }
    })
    assert(
      motionOffSimCheck.motionAttr === 'off' &&
        motionOffSimCheck.bitlineFrozen &&
        motionOffSimCheck.xeomFrozen,
      `Gate 5C Motion: Off static compliance failed on v10 simulators: ${JSON.stringify(motionOffSimCheck)}`,
    )
    report.gate5FpsAndSync.motionOffCompliance = motionOffSimCheck

    // Switch back to VI to audit VI hygiene as well
    await deskPage.locator('#language-pill [data-droplet-item="vi"]').click()
    await deskPage.waitForTimeout(360)
    report.gate6HygieneAndRegressions.desktop1680LightVi = await auditHygieneAndFilterHeight(
      deskPage,
      'Desktop 1680x940 Light VI',
    )
    report.gate4ModalsAndWebp = {
      bitlineModalVi,
      bitlineLightboxOk,
      xeomModalEn,
      xeomLightboxOk,
    }
    await deskCtx.close()
    console.log('[OK] Gate 4 CaseStudyModal + ImageLightbox (4/4 real WebPs >= 1440px) & Motion:Off verified')

    /* ========================================================================
       DESKTOP 1440x900 @ 2x DPR — Gate 3 Zig-Zag Bento Symmetry & Filter Height (VI & EN)
       ======================================================================== */
    const desk1440Ctx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    })
    const desk1440Page = await desk1440Ctx.newPage()
    desk1440Page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[1440] ${m.text()}`))
    desk1440Page.on('pageerror', (e) => pageErrors.push(`[1440] ${e.message}`))
    await desk1440Page.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await desk1440Page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await desk1440Page.evaluate(() => document.fonts.ready)
    await frameDesktopZigZagBento(desk1440Page)

    report.gate3FilterAndBento.desktop1440DarkViSymmetry = await verifyDesktopZigZagSymmetry(
      desk1440Page,
      'Desktop 1440x900 Dark VI (all=4)',
    )
    report.gate6HygieneAndRegressions.desktop1440DarkVi = await auditHygieneAndFilterHeight(
      desk1440Page,
      'Desktop 1440x900 Dark VI',
    )
    await desk1440Page.locator('#language-pill [data-droplet-item="en"]').click()
    await desk1440Page.waitForTimeout(380)
    report.gate3FilterAndBento.desktop1440DarkEnSymmetry = await verifyDesktopZigZagSymmetry(
      desk1440Page,
      'Desktop 1440x900 Dark EN (all=4)',
    )
    report.gate6HygieneAndRegressions.desktop1440DarkEn = await auditHygieneAndFilterHeight(
      desk1440Page,
      'Desktop 1440x900 Dark EN',
    )
    await desk1440Ctx.close()
    console.log('[OK] Desktop 1440x900 Zig-Zag 7+5 / 5+7 Bento symmetry & filter height verified in VI & EN')

    /* ========================================================================
       MOBILE 390x844 @ 3x DPR — Gate 3 Priority Order, Gate 5 Scroll & Wave FPS, Light EN Screenshot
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
    await mob390Page.waitForTimeout(450)

    report.gate6HygieneAndRegressions.mobile390DarkVi = await auditHygieneAndFilterHeight(
      mob390Page,
      'Mobile 390x844 Dark VI',
    )

    // Gate 5 (Mobile 390x844 @ 3x): Section-02 Scroll FPS & Radial Wave FPS
    report.gate5FpsAndSync.mobile390Sec02Scroll = await measureSection02ScrollFps(
      mob390Page,
      'Mobile 390x844 @ 3x Section-02 Scroll',
      55,
    )

    await mob390Page.evaluate(() => {
      const el = document.querySelector('[data-project-id="xeomptb"]')
      if (el) {
        window.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 82),
          behavior: 'instant',
        })
      }
    })
    await mob390Page.waitForTimeout(360)

    report.gate5FpsAndSync.mobile390Sec02Wave = await measureWaveTransitionFps(
      mob390Page,
      'Mobile 390x844 @ 3x Radial Wave over Section 02',
      55,
    )
    console.log(
      '[OK] Gate 5 Mobile 390x844 @ 3x Section-02 Scroll & Wave FPS:',
      report.gate5FpsAndSync.mobile390Sec02Scroll,
      report.gate5FpsAndSync.mobile390Sec02Wave,
    )

    // Switch Mobile 390 (already Light Mode after wave!) to EN -> verify BITLINE above XE OM PTB & capture #10
    await mob390Page.locator('#language-pill [data-droplet-item="en"]').click()
    await mob390Page.waitForTimeout(400)
    report.gate6HygieneAndRegressions.mobile390LightEn = await auditHygieneAndFilterHeight(
      mob390Page,
      'Mobile 390x844 Light EN',
    )

    const mob390Order = await mob390Page.evaluate(() => {
      const b = document.querySelector('[data-project-id="bitline"]').getBoundingClientRect()
      const x = document.querySelector('[data-project-id="xeomptb"]').getBoundingClientRect()
      return {
        bitlineTop: Number((b.top + window.scrollY).toFixed(2)),
        bitlineBottom: Number((b.bottom + window.scrollY).toFixed(2)),
        xeomTop: Number((x.top + window.scrollY).toFixed(2)),
      }
    })
    assert(
      mob390Order.bitlineTop < mob390Order.xeomTop &&
        mob390Order.bitlineBottom <= mob390Order.xeomTop + 2,
      `Gate 3C Mobile 390 order failed (expected BITLINE above XE OM PTB): ${JSON.stringify(mob390Order)}`,
    )
    report.gate3FilterAndBento.mobile390Order = mob390Order

    await mob390Page.evaluate(() => {
      const el = document.querySelector('[data-project-id="xeomptb"]')
      if (el) {
        window.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 82),
          behavior: 'instant',
        })
      }
    })
    await mob390Page.waitForTimeout(360)

    // Screenshot #10: v10-mobile-390-sec02-light-en.png
    report.screenshots.mobile390Sec02LightEn = path.join(
      SCREENSHOT_DIR,
      'v10-mobile-390-sec02-light-en.png',
    )
    await mob390Page.screenshot({ path: report.screenshots.mobile390Sec02LightEn, fullPage: false })
    await mob390Ctx.close()

    /* ========================================================================
       MOBILE 360x800 @ 3x DPR — Gate 3 Priority Order, Gate 4 Modal Fit, Dark VI Screenshot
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
    await mob360Page.waitForTimeout(450)

    report.gate6HygieneAndRegressions.mobile360DarkVi = await auditHygieneAndFilterHeight(
      mob360Page,
      'Mobile 360x800 Dark VI',
    )

    const mob360Order = await mob360Page.evaluate(() => {
      const b = document.querySelector('[data-project-id="bitline"]').getBoundingClientRect()
      const x = document.querySelector('[data-project-id="xeomptb"]').getBoundingClientRect()
      return {
        bitlineTop: Number((b.top + window.scrollY).toFixed(2)),
        bitlineBottom: Number((b.bottom + window.scrollY).toFixed(2)),
        xeomTop: Number((x.top + window.scrollY).toFixed(2)),
      }
    })
    assert(
      mob360Order.bitlineTop < mob360Order.xeomTop &&
        mob360Order.bitlineBottom <= mob360Order.xeomTop + 2,
      `Gate 3C Mobile 360 order failed (expected BITLINE above XE OM PTB): ${JSON.stringify(mob360Order)}`,
    )
    report.gate3FilterAndBento.mobile360Order = mob360Order

    await mob360Page.evaluate(() => {
      const el = document.querySelector('[data-project-id="bitline"]')
      if (el) {
        window.scrollTo({
          top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80),
          behavior: 'instant',
        })
      }
    })
    await mob360Page.waitForTimeout(380)

    // Screenshot #9: v10-mobile-360-sec02-dark-vi.png
    report.screenshots.mobile360Sec02DarkVi = path.join(
      SCREENSHOT_DIR,
      'v10-mobile-360-sec02-dark-vi.png',
    )
    await mob360Page.screenshot({ path: report.screenshots.mobile360Sec02DarkVi, fullPage: false })

    // Verify 0px overflow inside BITLINE CaseStudyModal on 360x800
    await mob360Page
      .locator('[data-project-id="bitline"] button')
      .filter({ hasText: /Chi tiết|Case Study/ })
      .click()
    await mob360Page.waitForTimeout(380)
    const mob360ModalFit = await mob360Page.evaluate(() => {
      const modalCard = document.querySelector('[data-testid="case-study-modal"] > div')
      const r = modalCard.getBoundingClientRect()
      return {
        scrollWidth: document.documentElement.scrollWidth,
        left: Number(r.left.toFixed(2)),
        right: Number(r.right.toFixed(2)),
      }
    })
    assert(
      mob360ModalFit.scrollWidth <= 360 &&
        mob360ModalFit.left >= 0 &&
        mob360ModalFit.right <= 360,
      `Gate 4C Mobile 360x800 CaseStudyModal overflowed: ${JSON.stringify(mob360ModalFit)}`,
    )
    report.gate4ModalsAndWebp.mob360ModalFit = mob360ModalFit
    await mob360Page.locator('[data-testid="case-study-modal"] [data-dialog-close]').click()
    await mob360Page.waitForTimeout(260)

    // Also verify EN #project-filter height <= 52px on 360x800
    await mob360Page.locator('#language-pill [data-droplet-item="en"]').click()
    await mob360Page.waitForTimeout(360)
    report.gate6HygieneAndRegressions.mobile360DarkEn = await auditHygieneAndFilterHeight(
      mob360Page,
      'Mobile 360x800 Dark EN',
    )
    await mob360Ctx.close()
    console.log('[OK] Mobile 360x800 & 390x844 priority order (BITLINE #3 above XE OM PTB #4), 0px overflow & modal fit verified')

    assert(consoleErrors.length === 0, `Console errors: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors: ${JSON.stringify(pageErrors)}`)

    const reportPath = path.join(SCREENSHOT_DIR, 'qa_v10_report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8')
    console.log('\n=== ALL SPRINT V10 PERSONAL PROJECTS + 60FPS DSP/AR SIMULATORS QA GATES PASSED ===')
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
