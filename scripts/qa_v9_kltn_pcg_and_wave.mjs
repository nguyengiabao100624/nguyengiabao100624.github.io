import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/e144490a-9a1b-463e-9652-12a68ce6176c/v9',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4225
const BASE_URL = `http://127.0.0.1:${PORT}`

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function assert(condition, message) {
  if (!condition) {
    throw new Error(`V9 QA GATE FAILED: ${message}`)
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
 * Capture an exact mid-wave ViewTransition screenshot by clicking [data-testid="theme-toggle"],
 * waiting for Chromium's Top-Layer ::view-transition-new(root) & ::view-transition-new(liquid-theme-wave)
 * WAAPI animations, seeking to exact mid-flight `wallTargetMs`, snapping PNG, and resuming cleanly.
 */
async function captureExactMidWaveScreenshot(page, wallTargetMs, outPath) {
  const snapMeta = await page.evaluate(async (ms) => {
    const btn = document.querySelector('[data-testid="theme-toggle"]')
    if (!btn) throw new Error('Missing [data-testid="theme-toggle"]')
    const br = btn.getBoundingClientRect()
    const expectedCx = Number((br.left + br.width / 2).toFixed(2))
    const expectedCy = Number((br.top + br.height / 2).toFixed(2))

    const tClick = performance.now()
    btn.click()

    const deadline = tClick + 300
    let vtAnims = []
    while (performance.now() < deadline) {
      const all = document.getAnimations({ subtree: true })
      vtAnims = all.filter(
        (a) => a.playState === 'running' && (a.effect?.pseudoElement || '').includes('view-transition'),
      )
      if (vtAnims.length >= 2) break
      await new Promise((r) => requestAnimationFrame(r))
    }
    if (vtAnims.length < 2) {
      throw new Error(`Expected >= 2 running view-transition animations, found ${vtAnims.length}`)
    }

    const readyLatencyMs = Math.min(65, Math.max(0, performance.now() - tClick))
    const seekAnimMs = Math.max(46, Math.round(ms - readyLatencyMs))

    for (const a of document.getAnimations({ subtree: true })) {
      if (a.playState !== 'running') continue
      const pe = a.effect?.pseudoElement || ''
      const dur = Number(a.effect?.getComputedTiming?.().duration || 0)
      if (pe.includes('view-transition') || (dur > 0 && dur <= 600)) {
        a.pause()
        a.currentTime = seekAnimMs
      }
    }

    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

    const rootAnim = vtAnims.find((a) => a.effect?.pseudoElement === '::view-transition-new(root)')
    return {
      wallTargetMs: ms,
      seekAnimMs,
      expectedCx,
      expectedCy,
      rootKeyframes: rootAnim ? rootAnim.effect.getKeyframes().map((k) => k.clipPath) : [],
      rootProgress: rootAnim
        ? Number((rootAnim.effect.getComputedTiming().progress || 0).toFixed(3))
        : null,
      newTheme: document.documentElement.getAttribute('data-theme'),
    }
  }, wallTargetMs)

  await page.screenshot({ path: outPath, fullPage: false })

  await page.evaluate(() => {
    for (const a of document.getAnimations({ subtree: true })) {
      if (a.playState === 'paused') a.play()
    }
  })
  await page.waitForTimeout(540)

  const settled = await page.evaluate(() => {
    const wave = document.getElementById('liquid-theme-wave')
    const leaked = document
      .getAnimations({ subtree: true })
      .filter((a) => (a.effect?.pseudoElement || '').includes('view-transition')).length
    return {
      theme: document.documentElement.getAttribute('data-theme'),
      transitioningAttr: document.documentElement.getAttribute('data-theme-transitioning'),
      waveOpacity: wave ? Number(getComputedStyle(wave).opacity) : null,
      leakedVtAnims: leaked,
    }
  })
  assert(
    settled.transitioningAttr === null && settled.waveOpacity === 0 && settled.leakedVtAnims === 0,
    `Wave state did not clean up after ${path.basename(outPath)}: ${JSON.stringify(settled)}`,
  )

  return { ...snapMeta, settled, screenshot: outPath }
}

/**
 * Gate 2 Live Radial Wave Telemetry
 */
async function measureLiveRadialWaveTelemetry(page, label) {
  const data = await page.evaluate(async () => {
    const waitMs = (ms, t0) =>
      new Promise((resolve) => {
        const check = () => {
          if (performance.now() - t0 >= ms) resolve()
          else requestAnimationFrame(check)
        }
        setTimeout(check, Math.max(0, ms - 12))
      })

    const btn = document.querySelector('[data-testid="theme-toggle"]')
    const br = btn.getBoundingClientRect()
    const btnCx = Number((br.left + br.width / 2).toFixed(2))
    const btnCy = Number((br.top + br.height / 2).toFixed(2))

    const sampleRunning = () => {
      const anims = document.getAnimations({ subtree: true })
      const running = anims.filter((a) => a.playState === 'running')
      const rootAnim = running.find((a) => a.effect?.pseudoElement === '::view-transition-new(root)')
      const waveAnim = running.find(
        (a) => a.effect?.pseudoElement === '::view-transition-new(liquid-theme-wave)',
      )
      return {
        hasRootAnim: Boolean(rootAnim),
        hasWaveAnim: Boolean(waveAnim),
        rootKeyframes: rootAnim ? rootAnim.effect.getKeyframes().map((k) => k.clipPath) : [],
        rootProgress: rootAnim
          ? Number((rootAnim.effect.getComputedTiming().progress || 0).toFixed(3))
          : null,
      }
    }

    const t0 = performance.now()
    btn.click()

    while (performance.now() - t0 < 145) {
      const running = document
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running' && (a.effect?.pseudoElement || '').includes('view-transition'))
      if (running.length >= 2 && performance.now() - t0 >= 95) break
      await new Promise((r) => requestAnimationFrame(r))
    }
    const t95Elapsed = Math.round(performance.now() - t0)
    const t95 = { ...sampleRunning(), wallClockMs: t95Elapsed }

    await waitMs(Math.max(215, t95Elapsed + 95), t0)
    const t215Elapsed = Math.round(performance.now() - t0)
    const t215 = { ...sampleRunning(), wallClockMs: t215Elapsed }

    await waitMs(580, t0)
    const wave = document.getElementById('liquid-theme-wave')
    const leaked = document
      .getAnimations({ subtree: true })
      .filter((a) => (a.effect?.pseudoElement || '').includes('view-transition')).length

    return {
      btnCx,
      btnCy,
      t95,
      t215,
      settled: {
        theme: document.documentElement.getAttribute('data-theme'),
        transitioningAttr: document.documentElement.getAttribute('data-theme-transitioning'),
        waveOpacity: wave ? Number(getComputedStyle(wave).opacity) : null,
        leakedVtAnims: leaked,
        metaThemeColor:
          document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
      },
    }
  })

  assert(
    data.t95.hasRootAnim && data.t95.hasWaveAnim && data.t215.hasRootAnim && data.t215.hasWaveAnim,
    `${label}: Missing running view-transition animations! ${JSON.stringify({ t95: data.t95, t215: data.t215 })}`,
  )
  assert(
    data.t95.rootProgress >= 0 &&
      data.t215.rootProgress > data.t95.rootProgress + 0.08 &&
      data.t215.rootProgress < 1,
    `${label}: Unexpected wave progress trajectory: t95=${data.t95.rootProgress}, t215=${data.t215.rootProgress}`,
  )

  const clip0 = String(data.t95.rootKeyframes[0] || '')
  const m = clip0.match(/circle\(\s*[\d.]+px\s+at\s+([\d.]+)px\s+([\d.]+)px\s*\)/i)
  assert(m !== null, `${label}: Missing circle(... at cx cy) in "${clip0}"`)
  const waveCx = Number(m[1])
  const waveCy = Number(m[2])
  const dx = Number(Math.abs(waveCx - data.btnCx).toFixed(2))
  const dy = Number(Math.abs(waveCy - data.btnCy).toFixed(2))
  assert(dx <= 2 && dy <= 2, `${label}: Epicenter delta (${dx}px, ${dy}px) > 2px!`)
  assert(
    data.settled.transitioningAttr === null &&
      data.settled.waveOpacity === 0 &&
      data.settled.leakedVtAnims === 0,
    `${label}: Dirty post-wave state: ${JSON.stringify(data.settled)}`,
  )

  return { ...data, epicenterDelta: { waveCx, waveCy, dx, dy } }
}

/**
 * Gate 3A: Measure live requestAnimationFrame FPS throughout the 440ms radial wave transition.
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
        .some((a) => a.playState === 'running' && a.effect?.pseudoElement === '::view-transition-new(root)')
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

  await page.waitForTimeout(220)
  assert(
    stats.avgFps >= minFps,
    `${label}: Expected wave FPS >= ${minFps}, got ${stats.avgFps} fps (p95=${stats.p95FrameMs}ms, max=${stats.maxFrameMs}ms, capture=${stats.snapshotCaptureMs}ms)`,
  )
  assert(stats.maxFrameMs < 85, `${label}: Frame freeze during wave (${stats.maxFrameMs}ms)!`)
  return stats
}

/**
 * Gate 3B: Measure live 1.4s continuous page scroll FPS (0 -> maxScroll -> 0).
 */
async function measureLiveScrollFps(page, label, minFps = 58) {
  const stats = await page.evaluate(async () => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const durationMs = 1400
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
        let y = 0
        if (elapsed <= halfMs) {
          const p = Math.min(1, elapsed / halfMs)
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          y = maxScroll * eased
        } else {
          const p = Math.min(1, (elapsed - halfMs) / halfMs)
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          y = maxScroll * (1 - eased)
        }
        window.scrollTo({ top: y, behavior: 'instant' })
        if (elapsed < durationMs) requestAnimationFrame(step)
        else {
          window.scrollTo({ top: 0, behavior: 'instant' })
          resolve()
        }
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
      maxScrollPx: Math.round(maxScroll),
      totalFrames,
      totalMs: Math.round(totalMs),
      avgFps,
      p95FrameMs,
      maxFrameMs,
    }
  })

  await page.waitForTimeout(300)
  assert(
    stats.avgFps >= minFps,
    `${label}: Expected scroll FPS >= ${minFps}, got ${stats.avgFps} fps (p95=${stats.p95FrameMs}ms, max=${stats.maxFrameMs}ms)`,
  )
  return stats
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
    gate1KltnPcg: {},
    gate2RadialWave: {},
    gate3Fps: {},
    gate4SyncSpamKeyboardMotionOff: {},
    gate5MobileFit: {},
    gate6ZeroRegressions: {},
    screenshots: {},
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    console.log(`[OK] Vite preview server ready at ${BASE_URL}`)

    for (const pdfPath of ['/cv/Nguyen_Gia_Bao_CV_VI.pdf', '/cv/Nguyen_Gia_Bao_CV_EN.pdf']) {
      const res = await fetch(`${BASE_URL}${pdfPath}`)
      assert(res.status === 200, `${pdfPath} HTTP ${res.status}`)
      const buf = new Uint8Array(await res.arrayBuffer())
      const header = String.fromCharCode(...buf.slice(0, 5))
      assert(header === '%PDF-', `${pdfPath} invalid PDF header "${header}"`)
      report.pdfs.push({ path: pdfPath, status: res.status, kb: Math.round(buf.byteLength / 1024) })
    }

    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true })

    /* ========================================================================
       DESKTOP 1680x940 @ 2x DPR — Gates 1, 2, 3, 4, 6 + Desktop & PCG Closeups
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
      window.__unhandledRejections = []
      window.addEventListener('unhandledrejection', (ev) => {
        window.__unhandledRejections.push(String(ev.reason || 'unknown'))
      })
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })

    await deskPage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await deskPage.evaluate(() => document.fonts.ready)

    // Decode all lazy-loaded images once across the page and let one-time <Reveal> entrances settle
    await deskPage.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 440) {
        window.scrollTo({ top: y, behavior: 'instant' })
        await new Promise((r) => setTimeout(r, 55))
      }
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    await deskPage.waitForTimeout(980)

    // Gate 3B (Desktop): Continuous 1.4s Live Page Scroll FPS (>= 58 fps)
    report.gate3Fps.desktop1680Scroll = await measureLiveScrollFps(
      deskPage,
      'Desktop 1680x940 @ 2x Live Page Scroll',
      58,
    )
    console.log('[OK] Gate 3B Desktop 1680x940 Scroll FPS:', report.gate3Fps.desktop1680Scroll)

    /* ------------------------------------------------------------------------
       GATE 1: Authentic KLTN Shcare R9/R250 PCG Telemetry Verification
       ------------------------------------------------------------------------ */
    await deskPage.evaluate(() => {
      const el = document.getElementById('projects')
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 68, behavior: 'instant' })
    })
    await deskPage.waitForTimeout(520)

    // Capture Dark VI Shcare full-window + PCG closeup (Filtered DSP)
    report.screenshots.desktopShcareDarkVi = path.join(SCREENSHOT_DIR, 'v9-desktop-shcare-dark-vi.png')
    await deskPage.screenshot({ path: report.screenshots.desktopShcareDarkVi, fullPage: false })

    report.screenshots.pcgCloseupDarkViDsp = path.join(SCREENSHOT_DIR, 'v9-pcg-closeup-dark-vi-dsp.png')
    await deskPage
      .getByTestId('shcare-pcg-monitor')
      .screenshot({ path: report.screenshots.pcgCloseupDarkViDsp })

    const pcgInitial = await deskPage.evaluate(() => {
      const tag = document.querySelector('[data-testid="pcg-passband-tag"]')
      const canvas = document.querySelector('[data-testid="shcare-pcg-canvas"]')
      const bpmCard = document.querySelector('[data-testid="pcg-bpm-readout"]')
      return {
        passbandTag: (tag?.textContent || '').trim(),
        s1Count: Number(canvas?.dataset.pcgS1Count || 0),
        s2Count: Number(canvas?.dataset.pcgS2Count || 0),
        noiseCount: Number(canvas?.dataset.pcgNoiseCount || 0),
        bpmAttr: canvas?.dataset.pcgBpm || '',
        bpmCardText: (bpmCard?.textContent || '').replace(/\s+/g, ' ').trim(),
      }
    })
    assert(
      pcgInitial.passbandTag === '25–400 Hz · 4s',
      `Expected passband tag "25–400 Hz · 4s", got "${pcgInitial.passbandTag}"`,
    )
    assert(
      pcgInitial.s1Count >= 3 && pcgInitial.s2Count >= 3 && pcgInitial.noiseCount >= 1,
      `Expected >=3 S1, >=3 S2, >=1 Noise in 4.0s window, got ${JSON.stringify(pcgInitial)}`,
    )
    assert(
      /7[2-6]\s*BPM/.test(pcgInitial.bpmCardText),
      `Expected valid 72-76 BPM readout, got "${pcgInitial.bpmCardText}"`,
    )

    // Sample pcgZone, pcg-cursor-status, and pcg-bpm-readout every 90ms over 4.4s (>1 full 3.22s super-cycle at 0.78x)
    const superCycleSamples = await deskPage.evaluate(async () => {
      const canvas = document.querySelector('[data-testid="shcare-pcg-canvas"]')
      const cursorEl = document.querySelector('[data-testid="pcg-cursor-status"]')
      const bpmEl = document.querySelector('[data-testid="pcg-bpm-readout"]')
      const samples = []
      const steps = Math.ceil(4400 / 90)
      for (let i = 0; i < steps; i += 1) {
        samples.push({
          tMs: i * 90,
          zone: canvas.dataset.pcgZone || '',
          bpmAttr: canvas.dataset.pcgBpm || '',
          cursorText: (cursorEl.textContent || '').replace(/\s+/g, ' ').trim(),
          bpmText: (bpmEl.textContent || '').replace(/\s+/g, ' ').trim(),
        })
        await new Promise((r) => setTimeout(r, 90))
      }
      return samples
    })

    const zonesSeenVi = [...new Set(superCycleSamples.map((s) => s.zone))]
    assert(
      zonesSeenVi.includes('s1') && zonesSeenVi.includes('s2') && zonesSeenVi.includes('noise'),
      `Expected pcgZone to traverse s1, s2, and noise over 4.4s, saw [${zonesSeenVi.join(', ')}]`,
    )
    const noiseSamplesVi = superCycleSamples.filter((s) => s.zone === 'noise')
    assert(noiseSamplesVi.length >= 2, 'Expected >= 2 samples inside suspected noise zone')
    for (const ns of noiseSamplesVi) {
      assert(
        ns.cursorText.includes('Đoạn nghi nhiễu') &&
          ns.bpmText.includes('Giữ số · Bỏ đoạn nhiễu') &&
          /7[2-6]\s*BPM/.test(ns.bpmText),
        `VI Noise zone telemetry mismatch: ${JSON.stringify(ns)}`,
      )
    }
    console.log(
      `[OK] Gate 1A VI Filtered DSP verified: S1=${pcgInitial.s1Count}, S2=${pcgInitial.s2Count}, Noise=${pcgInitial.noiseCount}, zones=[${zonesSeenVi.join(', ')}]`,
    )

    // Switch #shcare-pcg-pill to 'Tín hiệu gốc' ('raw') & verify viscous droplet glide + Raw PCM16 state
    const rawGlideAndState = await deskPage.evaluate(async () => {
      const thumb = document.querySelector('[data-droplet-thumb="shcare-pcg-pill"]')
      const rawBtn = document.querySelector('#shcare-pcg-pill [data-droplet-item="raw"]')
      const left0 = Number(thumb.getBoundingClientRect().left.toFixed(2))
      rawBtn.click()
      await new Promise((r) => setTimeout(r, 68))
      const left68 = Number(thumb.getBoundingClientRect().left.toFixed(2))
      await new Promise((r) => setTimeout(r, 420))
      const left488 = Number(thumb.getBoundingClientRect().left.toFixed(2))

      const tag = (document.querySelector('[data-testid="pcg-passband-tag"]')?.textContent || '').trim()
      const canvas = document.querySelector('[data-testid="shcare-pcg-canvas"]')
      const bpmText = (document.querySelector('[data-testid="pcg-bpm-readout"]')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
      const cursorText = (
        document.querySelector('[data-testid="pcg-cursor-status"]')?.textContent || ''
      )
        .replace(/\s+/g, ' ')
        .trim()

      return {
        left0,
        left68,
        left488,
        tag,
        datasetBpm: canvas.dataset.pcgBpm,
        datasetZone: canvas.dataset.pcgZone,
        bpmText,
        cursorText,
      }
    })
    assert(
      rawGlideAndState.left488 < rawGlideAndState.left68 - 4 &&
        rawGlideAndState.left68 < rawGlideAndState.left0 - 4,
      `#shcare-pcg-pill droplet did not glide smoothly Filtered -> Raw! ${JSON.stringify(rawGlideAndState)}`,
    )
    assert(
      rawGlideAndState.tag === 'WAV PCM16 · 4s' &&
        rawGlideAndState.datasetBpm === '--' &&
        rawGlideAndState.bpmText.includes('— BPM') &&
        rawGlideAndState.cursorText.includes('WAV gốc PCM16'),
      `Raw PCM16 state mismatch: ${JSON.stringify(rawGlideAndState)}`,
    )
    console.log('[OK] Gate 1B Raw PCM16 droplet glide & unlabeled telemetry verified:', rawGlideAndState)

    // Switch to Light Mode while still in VI Raw to capture v9-pcg-closeup-light-vi-raw.png,
    // then switch back to Đã lọc DSP to capture v9-pcg-closeup-light-vi-dsp.png!
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)
    report.screenshots.pcgCloseupLightViRaw = path.join(SCREENSHOT_DIR, 'v9-pcg-closeup-light-vi-raw.png')
    await deskPage
      .getByTestId('shcare-pcg-monitor')
      .screenshot({ path: report.screenshots.pcgCloseupLightViRaw })

    await deskPage.locator('#shcare-pcg-pill [data-droplet-item="filtered"]').click()
    await deskPage.waitForTimeout(480)
    report.screenshots.pcgCloseupLightViDsp = path.join(SCREENSHOT_DIR, 'v9-pcg-closeup-light-vi-dsp.png')
    await deskPage
      .getByTestId('shcare-pcg-monitor')
      .screenshot({ path: report.screenshots.pcgCloseupLightViDsp })

    // Switch language VI -> EN in Light Filtered DSP mode & verify English clinical labels + screenshots
    await deskPage.locator('#language-pill [data-droplet-item="en"]').click()
    await deskPage.waitForTimeout(460)

    const enCheck = await deskPage.evaluate(async () => {
      const pillText = (document.getElementById('shcare-pcg-pill')?.textContent || '').replace(/\s+/g, ' ').trim()
      const bpmHeader = (document.querySelector('[data-testid="pcg-bpm-readout"]')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
      const legendText = (document.querySelector('[data-testid="pcg-legend-strip"]')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
      const cursorEl = document.querySelector('[data-testid="pcg-cursor-status"]')
      const bpmEl = document.querySelector('[data-testid="pcg-bpm-readout"]')
      const canvas = document.querySelector('[data-testid="shcare-pcg-canvas"]')

      const seenCursorTexts = new Set()
      let noiseHoldEnOk = false
      for (let i = 0; i < 48; i += 1) {
        const ct = (cursorEl.textContent || '').replace(/\s+/g, ' ').trim()
        const bt = (bpmEl.textContent || '').replace(/\s+/g, ' ').trim()
        seenCursorTexts.add(ct)
        if (canvas.dataset.pcgZone === 'noise') {
          if (ct.includes('Suspected Noise') && bt.includes('Held · Noise excluded')) {
            noiseHoldEnOk = true
          }
        }
        await new Promise((r) => setTimeout(r, 90))
      }

      return {
        pillText,
        bpmHeader,
        legendText,
        noiseHoldEnOk,
        seenCursorSummary: [...seenCursorTexts],
      }
    })
    assert(
      enCheck.pillText.includes('Filtered DSP') &&
        enCheck.pillText.includes('Raw PCM16') &&
        /Simulated BPM-S1/i.test(enCheck.bpmHeader) &&
        enCheck.legendText.includes('Noise') &&
        enCheck.noiseHoldEnOk &&
        enCheck.seenCursorSummary.some((t) => t.includes('S1 Detected')) &&
        enCheck.seenCursorSummary.some((t) => t.includes('S2 Detected')),
      `English KLTN PCG parity failed: ${JSON.stringify(enCheck)}`,
    )
    report.screenshots.pcgCloseupLightEnDsp = path.join(SCREENSHOT_DIR, 'v9-pcg-closeup-light-en-dsp.png')
    await deskPage
      .getByTestId('shcare-pcg-monitor')
      .screenshot({ path: report.screenshots.pcgCloseupLightEnDsp })

    report.screenshots.desktopShcareLightEn = path.join(SCREENSHOT_DIR, 'v9-desktop-shcare-light-en.png')
    await deskPage.screenshot({ path: report.screenshots.desktopShcareLightEn, fullPage: false })

    report.gate1KltnPcg = {
      viInitial: pcgInitial,
      zonesSeenVi,
      noiseHoldSampleVi: noiseSamplesVi[0],
      rawGlideAndState,
      enParityVerified: true,
    }
    console.log('[OK] Gate 1C EN clinical labels & Light Mode Shcare/PCG screenshots captured')

    /* ------------------------------------------------------------------------
       GATE 3A (Desktop Wave FPS >= 55) + GATE 2 (Radial Wave Telemetry & Mid-Wave PNGs)
       ------------------------------------------------------------------------ */
    // Switch back to Dark + VI while scrolled right over #projects (Shcare PCG visible!)
    await deskPage.locator('#language-pill [data-droplet-item="vi"]').click()
    await deskPage.waitForTimeout(450)
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)

    // Gate 3A: Measure Desktop 1680x940 @ 2x DPR Wave FPS directly over #projects (ShcarePcgMonitor visible!)
    report.gate3Fps.desktop1680WaveOverProjects = await measureWaveTransitionFps(
      deskPage,
      'Desktop 1680x940 @ 2x Wave Transition (Shcare PCG visible)',
      55,
    )
    console.log(
      '[OK] Gate 3A Desktop 1680x940 @ 2x Wave FPS over #projects:',
      report.gate3Fps.desktop1680WaveOverProjects,
    )

    // Currently Light Mode after wave -> return to Dark Mode cleanly
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)

    // Gate 2: Live Radial Wave Telemetry + Mid-Wave Desktop PNGs (135ms Dark->Light over Shcare PCG, 165ms Light->Dark over Hero)
    report.gate2RadialWave.desktopLive = await measureLiveRadialWaveTelemetry(
      deskPage,
      'Desktop 1680x940 Dark -> Light',
    )
    // Return to Dark to capture exact 135ms Dark -> Light over Shcare PCG
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)

    report.screenshots.desktopWaveDarkToLight135ms = path.join(
      SCREENSHOT_DIR,
      'v9-desktop-wave-dark-to-light-135ms.png',
    )
    const cap135 = await captureExactMidWaveScreenshot(
      deskPage,
      135,
      report.screenshots.desktopWaveDarkToLight135ms,
    )

    // Scroll to Hero (y=0) in Light Mode -> capture exact 165ms Light -> Dark over Hero
    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(520)
    report.screenshots.desktopWaveLightToDark165ms = path.join(
      SCREENSHOT_DIR,
      'v9-desktop-wave-light-to-dark-165ms.png',
    )
    const cap165 = await captureExactMidWaveScreenshot(
      deskPage,
      165,
      report.screenshots.desktopWaveLightToDark165ms,
    )
    report.gate2RadialWave.desktopMidWaveCaptures = { cap135, cap165 }
    console.log('[OK] Gate 2 Desktop Radial Wave Telemetry & 135ms / 165ms mid-wave PNGs captured')

    /* ------------------------------------------------------------------------
       GATE 4: Synchronous ngb-theme-sync Canvas Repaint, 8-Click Spam, Keyboard Enter, Motion: Off
       ------------------------------------------------------------------------ */
    await deskPage.evaluate(() => {
      const el = document.getElementById('projects')
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 68, behavior: 'instant' })
    })
    await deskPage.waitForTimeout(450)

    const syncProof = await deskPage.evaluate(async () => {
      const canvas = document.querySelector('[data-testid="shcare-pcg-canvas"]')
      const beforeUrl = canvas.toDataURL()
      let syncTheme = null
      let syncUrl = null
      window.addEventListener(
        'ngb-theme-sync',
        (ev) => {
          syncTheme = ev.detail
          syncUrl = canvas.toDataURL()
        },
        { once: true },
      )
      document.querySelector('[data-testid="theme-toggle"]').click()
      await new Promise((r) => setTimeout(r, 580))
      return {
        syncTheme,
        repaintedSynchronously: Boolean(syncUrl && syncUrl !== beforeUrl),
        lightMetaColor:
          document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
      }
    })
    assert(
      syncProof.syncTheme === 'light' &&
        syncProof.repaintedSynchronously &&
        syncProof.lightMetaColor === '#e2ecf9',
      `Gate 4A ngb-theme-sync failed: ${JSON.stringify(syncProof)}`,
    )

    // 8-click rapid spam test at 70ms intervals
    const spam8 = await deskPage.evaluate(async () => {
      const startTheme = document.documentElement.getAttribute('data-theme')
      const btn = document.querySelector('[data-testid="theme-toggle"]')
      for (let i = 0; i < 8; i += 1) {
        btn.click()
        if (i < 7) await new Promise((r) => setTimeout(r, 70))
      }
      await new Promise((r) => setTimeout(r, 610))
      const leaked = document
        .getAnimations({ subtree: true })
        .filter((a) => (a.effect?.pseudoElement || '').includes('view-transition')).length
      return {
        startTheme,
        finalTheme: document.documentElement.getAttribute('data-theme'),
        storedTheme: localStorage.getItem('ngb-liquid-glass-theme'),
        transitioningAttr: document.documentElement.getAttribute('data-theme-transitioning'),
        leakedVtAnims: leaked,
        unhandledRejections: window.__unhandledRejections || [],
      }
    })
    assert(
      spam8.unhandledRejections.length === 0 &&
        spam8.leakedVtAnims === 0 &&
        spam8.transitioningAttr === null &&
        spam8.finalTheme === spam8.storedTheme &&
        spam8.finalTheme === spam8.startTheme,
      `Gate 4B 8-click spam stress failed: ${JSON.stringify(spam8)}`,
    )

    // Keyboard Enter activation
    await deskPage.getByTestId('theme-toggle').focus()
    await deskPage.keyboard.press('Enter')
    await deskPage.waitForTimeout(95)
    const kbCheck = await deskPage.evaluate(() => {
      const btn = document.querySelector('[data-testid="theme-toggle"]')
      const br = btn.getBoundingClientRect()
      const cx = Number((br.left + br.width / 2).toFixed(2))
      const cy = Number((br.top + br.height / 2).toFixed(2))
      const rootAnim = document
        .getAnimations({ subtree: true })
        .find((a) => a.playState === 'running' && a.effect?.pseudoElement === '::view-transition-new(root)')
      return {
        cx,
        cy,
        active: Boolean(rootAnim),
        clip0: rootAnim ? String(rootAnim.effect.getKeyframes()[0]?.clipPath || '') : '',
      }
    })
    const kbMatch = kbCheck.clip0.match(/circle\(\s*[\d.]+px\s+at\s+([\d.]+)px\s+([\d.]+)px\s*\)/i)
    assert(
      kbCheck.active &&
        kbMatch &&
        Math.abs(Number(kbMatch[1]) - kbCheck.cx) <= 2 &&
        Math.abs(Number(kbMatch[2]) - kbCheck.cy) <= 2,
      `Gate 4C Keyboard Enter epicenter failed: ${JSON.stringify(kbCheck)}`,
    )
    await deskPage.waitForTimeout(540)

    // Motion: Off instant bypass
    await deskPage.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await deskPage.waitForTimeout(260)
    await deskPage.getByRole('button', { name: /Chuyển động: Bật|Motion: On/ }).click()
    await deskPage.waitForTimeout(120)
    const motionOffCheck = await deskPage.evaluate(async () => {
      const before = document.documentElement.getAttribute('data-theme')
      document.querySelector('[data-testid="theme-toggle"]').click()
      await new Promise((r) => setTimeout(r, 25))
      const vtCount = document
        .getAnimations({ subtree: true })
        .filter((a) => (a.effect?.pseudoElement || '').includes('view-transition')).length
      const after = document.documentElement.getAttribute('data-theme')
      return {
        motionAttr: document.documentElement.getAttribute('data-motion'),
        before,
        after,
        vtCount,
      }
    })
    assert(
      motionOffCheck.motionAttr === 'off' &&
        motionOffCheck.before !== motionOffCheck.after &&
        motionOffCheck.vtCount === 0,
      `Gate 4D Motion: Off instant bypass failed: ${JSON.stringify(motionOffCheck)}`,
    )
    await deskPage.getByRole('button', { name: /Chuyển động: Tắt|Motion: Off/ }).click()
    await deskPage.waitForTimeout(150)

    report.gate4SyncSpamKeyboardMotionOff = {
      syncProof,
      spam8,
      kbCheck,
      motionOffCheck,
    }
    console.log('[OK] Gate 4 Sync repaint, 8-click spam (0 leaked anims), Keyboard Enter, and Motion: Off passed')

    // Gate 6: Zero Regressions (Morphing Header, 32px Profile Orb, Content Integrity)
    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(560)
    const regressions = await deskPage.evaluate(async () => {
      const bar = document.querySelector('[data-testid="morphing-header-bar"]')
      const shell = document.querySelector('[data-testid="header-glass-shell"]')
      const orb = document.querySelector('[data-testid="header-profile-orb"]')
      const svg = orb?.querySelector('svg')

      const topOpacity = Number(getComputedStyle(shell).opacity)
      const topW = Number(bar.getBoundingClientRect().width.toFixed(2))
      window.scrollTo({ top: 260, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 560))
      const scrolledOpacity = Number(getComputedStyle(shell).opacity)
      const scrolledW = Math.round(bar.getBoundingClientRect().width)
      window.scrollTo({ top: 0, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 560))

      const text = document.body.innerText || ''
      const harvard = (text.match(/harvard/gi) || []).length
      const gpa = (text.match(/\bgpa\b/gi) || []).length
      const emojis = (text.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length
      const dashedTags = Array.from(document.querySelectorAll('li')).filter(
        (li) => getComputedStyle(li).borderTopStyle === 'dashed',
      ).length
      const imgs = Array.from(document.querySelectorAll('img'))
      const allImgsOk = imgs.length >= 8 && imgs.every((i) => i.complete && i.naturalWidth > 0)

      return {
        topOpacity,
        topW,
        scrolledOpacity,
        scrolledW,
        svgW: svg ? Number(svg.getBoundingClientRect().width.toFixed(2)) : 0,
        orbText: (orb?.textContent || '').trim(),
        harvard,
        gpa,
        emojis,
        dashedTags,
        imgCount: imgs.length,
        allImgsOk,
      }
    })
    assert(
      regressions.topOpacity === 0 &&
        regressions.topW >= 1580 &&
        regressions.scrolledOpacity === 1 &&
        regressions.scrolledW === 1280 &&
        regressions.svgW >= 30 &&
        regressions.orbText === '' &&
        regressions.harvard === 0 &&
        regressions.gpa === 0 &&
        regressions.emojis === 0 &&
        regressions.dashedTags >= 5 &&
        regressions.allImgsOk,
      `Gate 6 regression detected: ${JSON.stringify(regressions)}`,
    )
    report.gate6ZeroRegressions = regressions
    await deskCtx.close()
    console.log('[OK] Gate 6 Zero regressions confirmed:', regressions)

    /* ========================================================================
       MOBILE 390x844 @ 3x DPR — Gate 3 (Mobile Scroll & Wave FPS), Gate 5 Fit, Screenshots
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

    // Gate 3B (Mobile 390 @ 3x DPR): Live Page Scroll FPS (>= 58 fps)
    report.gate3Fps.mobile390Dpr3Scroll = await measureLiveScrollFps(
      mob390Page,
      'Mobile 390x844 @ 3x Live Page Scroll',
      58,
    )
    console.log('[OK] Gate 3B Mobile 390x844 @ 3x Scroll FPS:', report.gate3Fps.mobile390Dpr3Scroll)

    // Scroll Mobile 390x844 to ShcarePcgMonitor
    await mob390Page.evaluate(() => {
      const mon = document.querySelector('[data-testid="shcare-pcg-monitor"]')
      if (mon) {
        const y = mon.getBoundingClientRect().top + window.scrollY - 88
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
    })
    await mob390Page.waitForTimeout(480)

    // Gate 3A (Mobile 390 @ 3x DPR): Radial Wave FPS (>= 55 fps)
    report.gate3Fps.mobile390Dpr3Wave = await measureWaveTransitionFps(
      mob390Page,
      'Mobile 390x844 @ 3x Wave Transition (PCG visible)',
      55,
    )
    console.log('[OK] Gate 3A Mobile 390x844 @ 3x Wave FPS:', report.gate3Fps.mobile390Dpr3Wave)

    // Now in Light VI on Mobile 390 -> capture v9-mobile-390-shcare-light-vi.png!
    await mob390Page.waitForTimeout(380)
    report.screenshots.mobile390ShcareLightVi = path.join(
      SCREENSHOT_DIR,
      'v9-mobile-390-shcare-light-vi.png',
    )
    await mob390Page.screenshot({ path: report.screenshots.mobile390ShcareLightVi, fullPage: false })

    // Switch back to Dark, then capture v9-mobile-390-wave-dark-to-light-150ms.png over Shcare PCG!
    await mob390Page.getByTestId('theme-toggle').click()
    await mob390Page.waitForTimeout(580)
    report.screenshots.mobile390WaveDarkToLight150ms = path.join(
      SCREENSHOT_DIR,
      'v9-mobile-390-wave-dark-to-light-150ms.png',
    )
    const mobCap150 = await captureExactMidWaveScreenshot(
      mob390Page,
      150,
      report.screenshots.mobile390WaveDarkToLight150ms,
    )
    report.gate2RadialWave.mobile390MidWaveCapture = mobCap150

    const mob390Fit = await mob390Page.evaluate(() => {
      const segIds = ['language-pill', 'hardware-views', 'shcare-pcg-pill', 'project-filter', 'skills-filter']
      const segHeights = Object.fromEntries(
        segIds.map((id) => [
          id,
          Number((document.getElementById(id)?.getBoundingClientRect().height || 0).toFixed(2)),
        ]),
      )
      const mon = document.querySelector('[data-testid="shcare-pcg-monitor"]').getBoundingClientRect()
      const c1 = document.querySelector('[data-testid="pcg-cursor-status"]').getBoundingClientRect()
      const c2 = document.querySelector('[data-testid="pcg-bpm-readout"]').getBoundingClientRect()
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        segHeights,
        monitorBox: { left: Number(mon.left.toFixed(2)), right: Number(mon.right.toFixed(2)) },
        sideBySideCards: Math.abs(c1.top - c2.top) <= 2 && c1.width >= 135 && c2.width >= 135,
      }
    })
    assert(
      mob390Fit.scrollWidth <= mob390Fit.clientWidth &&
        Object.values(mob390Fit.segHeights).every((h) => h > 0 && h <= 52) &&
        mob390Fit.sideBySideCards,
      `Gate 5 Mobile 390x844 fit failed: ${JSON.stringify(mob390Fit)}`,
    )
    report.gate5MobileFit.mobile390 = mob390Fit
    await mob390Ctx.close()
    console.log('[OK] Gate 5 Mobile 390x844 fit & screenshots verified')

    /* ========================================================================
       MOBILE 360x800 @ 3x DPR — Gate 5 Strict 360px Fit + v9-mobile-360-shcare-dark-vi.png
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

    await mob360Page.evaluate(() => {
      const mon = document.querySelector('[data-testid="shcare-pcg-monitor"]')
      if (mon) {
        const y = mon.getBoundingClientRect().top + window.scrollY - 84
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
    })
    await mob360Page.waitForTimeout(480)

    report.screenshots.mobile360ShcareDarkVi = path.join(
      SCREENSHOT_DIR,
      'v9-mobile-360-shcare-dark-vi.png',
    )
    await mob360Page.screenshot({ path: report.screenshots.mobile360ShcareDarkVi, fullPage: false })

    const mob360Fit = await mob360Page.evaluate(() => {
      const segIds = ['language-pill', 'hardware-views', 'shcare-pcg-pill', 'project-filter', 'skills-filter']
      const segHeights = Object.fromEntries(
        segIds.map((id) => [
          id,
          Number((document.getElementById(id)?.getBoundingClientRect().height || 0).toFixed(2)),
        ]),
      )
      const mon = document.querySelector('[data-testid="shcare-pcg-monitor"]').getBoundingClientRect()
      const c1 = document.querySelector('[data-testid="pcg-cursor-status"]').getBoundingClientRect()
      const c2 = document.querySelector('[data-testid="pcg-bpm-readout"]').getBoundingClientRect()
      const canvas = document.querySelector('[data-testid="shcare-pcg-canvas"]')
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        segHeights,
        monitorBox: {
          left: Number(mon.left.toFixed(2)),
          right: Number(mon.right.toFixed(2)),
          width: Number(mon.width.toFixed(2)),
        },
        card1Width: Number(c1.width.toFixed(2)),
        card2Width: Number(c2.width.toFixed(2)),
        sideBySideCards: Math.abs(c1.top - c2.top) <= 2 && c1.width >= 125 && c2.width >= 125 && c2.right <= 360,
        pcgCounts: {
          s1: Number(canvas.dataset.pcgS1Count || 0),
          s2: Number(canvas.dataset.pcgS2Count || 0),
          noise: Number(canvas.dataset.pcgNoiseCount || 0),
        },
      }
    })
    assert(
      mob360Fit.scrollWidth <= 360 &&
        mob360Fit.monitorBox.left >= 0 &&
        mob360Fit.monitorBox.right <= 360 &&
        mob360Fit.sideBySideCards &&
        Object.values(mob360Fit.segHeights).every((h) => h > 0 && h <= 52) &&
        mob360Fit.pcgCounts.s1 >= 3 &&
        mob360Fit.pcgCounts.s2 >= 3 &&
        mob360Fit.pcgCounts.noise >= 1,
      `Gate 5 Mobile 360x800 fit failed: ${JSON.stringify(mob360Fit)}`,
    )
    report.gate5MobileFit.mobile360 = mob360Fit
    await mob360Ctx.close()
    console.log('[OK] Gate 5 Mobile 360x800 fit & v9-mobile-360-shcare-dark-vi.png verified:', mob360Fit)

    assert(consoleErrors.length === 0, `Console errors: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors: ${JSON.stringify(pageErrors)}`)

    const reportPath = path.join(SCREENSHOT_DIR, 'qa_v9_report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8')
    console.log('\n=== ALL SPRINT V9 KLTN PCG + 60FPS RADIAL THEME-WAVE QA GATES PASSED ===')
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
