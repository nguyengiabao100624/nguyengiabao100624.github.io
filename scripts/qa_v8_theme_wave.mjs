import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/e144490a-9a1b-463e-9652-12a68ce6176c/v8',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4218
const BASE_URL = `http://127.0.0.1:${PORT}`

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function assert(condition, message) {
  if (!condition) {
    throw new Error(`V8 QA GATE FAILED: ${message}`)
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
 * Trigger a real [data-testid="theme-toggle"] click, wait for Chromium's real
 * Top-Layer ::view-transition-new(root) & ::view-transition-new(liquid-theme-wave)
 * WAAPI animations to start, freeze them at exact `targetMs` so CDP Page.captureScreenshot
 * snaps the exact mid-wave frame with zero IPC drift, then resume and verify cleanup.
 */
async function captureExactMidWaveScreenshot(page, targetMs, outPath) {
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
      throw new Error(`Expected >= 2 view-transition WAAPI animations, found ${vtAnims.length}`)
    }

    const readyLatencyMs = Math.min(65, Math.max(0, performance.now() - tClick))
    const seekAnimMs = Math.max(42, Math.round(ms - readyLatencyMs))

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
    const waveAnim = vtAnims.find(
      (a) => a.effect?.pseudoElement === '::view-transition-new(liquid-theme-wave)',
    )
    return {
      targetMs: ms,
      expectedCx,
      expectedCy,
      rootKeyframes: rootAnim ? rootAnim.effect.getKeyframes() : [],
      rootProgress: rootAnim ? Number((rootAnim.effect.getComputedTiming().progress || 0).toFixed(3)) : null,
      waveProgress: waveAnim ? Number((waveAnim.effect.getComputedTiming().progress || 0).toFixed(3)) : null,
      newTheme: document.documentElement.getAttribute('data-theme'),
    }
  }, targetMs)

  await page.screenshot({ path: outPath, fullPage: false })

  await page.evaluate(() => {
    for (const a of document.getAnimations({ subtree: true })) {
      if (a.playState === 'paused') a.play()
    }
  })
  await page.waitForTimeout(540)

  const settled = await page.evaluate(() => {
    const wave = document.getElementById('liquid-theme-wave')
    return {
      theme: document.documentElement.getAttribute('data-theme'),
      transitioningAttr: document.documentElement.getAttribute('data-theme-transitioning'),
      waveOpacity: wave ? Number(getComputedStyle(wave).opacity) : null,
      metaThemeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
    }
  })

  assert(
    settled.transitioningAttr === null && settled.waveOpacity === 0,
    `Wave state did not clean up after ${path.basename(outPath)}: ${JSON.stringify(settled)}`,
  )

  return { ...snapMeta, settled, screenshot: outPath }
}

/**
 * Gate 1 Live Unpaused Telemetry: click [data-testid="theme-toggle"] and sample
 * live unpaused document.getAnimations({ subtree: true }) at t=95ms and t=215ms.
 */
async function measureLiveViewTransitionTelemetry(page, label) {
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

    const sampleAt = () => {
      const anims = document.getAnimations({ subtree: true })
      const runningVt = anims.filter((a) => a.playState === 'running')
      const rootAnim = runningVt.find((a) => a.effect?.pseudoElement === '::view-transition-new(root)')
      const waveAnim = runningVt.find(
        (a) => a.effect?.pseudoElement === '::view-transition-new(liquid-theme-wave)',
      )
      return {
        hasRootAnim: Boolean(rootAnim),
        hasWaveAnim: Boolean(waveAnim),
        retainedFinishedVtCount: anims.filter(
          (a) => a.playState === 'finished' && (a.effect?.pseudoElement || '').includes('view-transition'),
        ).length,
        rootKeyframes: rootAnim ? rootAnim.effect.getKeyframes().map((k) => k.clipPath) : [],
        rootProgress: rootAnim
          ? Number((rootAnim.effect.getComputedTiming().progress || 0).toFixed(3))
          : null,
        waveProgress: waveAnim
          ? Number((waveAnim.effect.getComputedTiming().progress || 0).toFixed(3))
          : null,
        currentTimeMs: rootAnim ? Number(Number(rootAnim.currentTime || 0).toFixed(1)) : null,
      }
    }

    const t0 = performance.now()
    btn.click()

    // Wait until vt.ready spawns the WAAPI animations (typically 25-55ms; up to ~115ms on cold shader compile),
    // then sample at >=95ms and >=215ms from click
    while (performance.now() - t0 < 140) {
      const running = document
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running' && (a.effect?.pseudoElement || '').includes('view-transition'))
      if (running.length >= 2 && performance.now() - t0 >= 95) break
      await new Promise((r) => requestAnimationFrame(r))
    }
    const t95Elapsed = Math.round(performance.now() - t0)
    const t95 = { ...sampleAt(), wallClockMs: t95Elapsed }

    await waitMs(Math.max(215, t95Elapsed + 95), t0)
    const t215Elapsed = Math.round(performance.now() - t0)
    const t215 = { ...sampleAt(), wallClockMs: t215Elapsed }

    await waitMs(560, t0)
    const wave = document.getElementById('liquid-theme-wave')
    const retainedAfterSettle = document
      .getAnimations({ subtree: true })
      .filter((a) => (a.effect?.pseudoElement || '').includes('view-transition')).length
    const settled = {
      theme: document.documentElement.getAttribute('data-theme'),
      transitioningAttr: document.documentElement.getAttribute('data-theme-transitioning'),
      waveOpacity: wave ? Number(getComputedStyle(wave).opacity) : null,
      retainedAfterSettle,
      metaThemeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
    }

    return { btnCx, btnCy, t95, t215, settled }
  })

  assert(
    data.t95.hasRootAnim && data.t95.hasWaveAnim,
    `${label}: Missing active ::view-transition-new(root) or ::view-transition-new(liquid-theme-wave) at t=95ms! ${JSON.stringify(data.t95)}`,
  )
  assert(
    data.t215.hasRootAnim && data.t215.hasWaveAnim,
    `${label}: Missing active view-transition animations at t=215ms! ${JSON.stringify(data.t215)}`,
  )
  assert(
    data.t95.rootProgress !== null &&
      data.t95.rootProgress >= 0 &&
      data.t215.rootProgress > data.t95.rootProgress + 0.1 &&
      data.t215.rootProgress < 1,
    `${label}: Unexpected radial wave progress trajectory: t95=${data.t95.rootProgress}, t215=${data.t215.rootProgress}`,
  )

  const clip0 = String(data.t95.rootKeyframes[0] || '')
  const m = clip0.match(/circle\(\s*[\d.]+px\s+at\s+([\d.]+)px\s+([\d.]+)px\s*\)/i)
  assert(m !== null, `${label}: ::view-transition-new(root) clipPath "${clip0}" missing circle(... at x y)!`)
  const waveCx = Number(m[1])
  const waveCy = Number(m[2])
  const dx = Number(Math.abs(waveCx - data.btnCx).toFixed(2))
  const dy = Number(Math.abs(waveCy - data.btnCy).toFixed(2))
  assert(
    dx <= 2 && dy <= 2,
    `${label}: Wave epicenter (${waveCx}, ${waveCy}) misaligned from button center (${data.btnCx}, ${data.btnCy}) by (${dx}px, ${dy}px)!`,
  )
  assert(
    data.settled.transitioningAttr === null &&
      data.settled.waveOpacity === 0 &&
      data.settled.retainedAfterSettle === 0,
    `${label}: Wave did not clean up at t=560ms: ${JSON.stringify(data.settled)}`,
  )

  return { ...data, parsedWaveCenter: { waveCx, waveCy, dx, dy } }
}

/**
 * Gate 2: Measure live requestAnimationFrame FPS throughout the 440ms radial theme wave
 * (recording snapshot capture latency tClick -> vt.ready separately from the 440ms wave animation).
 */
async function measureWaveTransitionFps(page, label) {
  const stats = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    const btn = document.querySelector('[data-testid="theme-toggle"]')
    const dts = []

    const tClick = performance.now()
    btn.click()

    // Wait for W3C ViewTransition capture phase to complete (vt.ready -> ::view-transition-new(root) running)
    const readyDeadline = tClick + 260
    while (performance.now() < readyDeadline) {
      const hasWave = document
        .getAnimations({ subtree: true })
        .some((a) => a.playState === 'running' && a.effect?.pseudoElement === '::view-transition-new(root)')
      if (hasWave) break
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
        if (now - tWaveStart < 440) {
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

  await page.waitForTimeout(180)
  assert(
    stats.avgFps >= 55,
    `${label}: Expected wave FPS >= 55, got ${stats.avgFps} fps (maxFrame=${stats.maxFrameMs}ms, capture=${stats.snapshotCaptureMs}ms)`,
  )
  assert(stats.maxFrameMs < 90, `${label}: Frame freeze during wave (${stats.maxFrameMs}ms)!`)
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
    viewTransitionSupported: false,
    gate1RadialWave: {},
    gate2WaveFps: {},
    gate3CanvasAndThemeColor: {},
    gate4StressKeyboardMotionOff: {},
    gate5ZeroRegressions: {},
    screenshots: {},
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    console.log(`[OK] Vite preview server listening on ${BASE_URL}`)

    for (const pdfPath of ['/cv/Nguyen_Gia_Bao_CV_VI.pdf', '/cv/Nguyen_Gia_Bao_CV_EN.pdf']) {
      const res = await fetch(`${BASE_URL}${pdfPath}`)
      assert(res.status === 200, `${pdfPath} HTTP ${res.status}`)
      const buf = new Uint8Array(await res.arrayBuffer())
      assert(String.fromCharCode(...buf.slice(0, 5)) === '%PDF-', `${pdfPath} invalid PDF header`)
    }

    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
    })

    /* ========================================================================
       DESKTOP 1680x940 @ 2x DPR — Gates 1, 2, 3, 4, 5 + Desktop Mid-Wave PNGs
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
    await deskPage.waitForTimeout(500)

    report.viewTransitionSupported = await deskPage.evaluate(
      () => typeof document.startViewTransition === 'function',
    )
    assert(report.viewTransitionSupported, 'Chrome missing document.startViewTransition!')
    console.log('[OK] document.startViewTransition supported = true')

    // Gate 1A: Live unpaused telemetry at t=95ms & t=215ms (Dark -> Light)
    const liveDarkToLight = await measureLiveViewTransitionTelemetry(
      deskPage,
      'Desktop 1680 Dark -> Light',
    )
    assert(liveDarkToLight.settled.theme === 'light', 'Expected settled theme="light"')
    assert(
      liveDarkToLight.settled.metaThemeColor === '#e2ecf9',
      `Expected Light theme-color #e2ecf9, got ${liveDarkToLight.settled.metaThemeColor}`,
    )

    // Live unpaused telemetry back (Light -> Dark)
    const liveLightToDark = await measureLiveViewTransitionTelemetry(
      deskPage,
      'Desktop 1680 Light -> Dark',
    )
    assert(liveLightToDark.settled.theme === 'dark', 'Expected settled theme="dark"')
    assert(
      liveLightToDark.settled.metaThemeColor === '#040812',
      `Expected Dark theme-color #040812, got ${liveLightToDark.settled.metaThemeColor}`,
    )
    report.gate1RadialWave.desktopLiveTelemetry = { liveDarkToLight, liveLightToDark }
    console.log(
      '[OK] Gate 1 Live Radial Wave Telemetry verified:',
      `epicenter=(${liveDarkToLight.btnCx}, ${liveDarkToLight.btnCy}), delta=(${liveDarkToLight.parsedWaveCenter.dx}px, ${liveDarkToLight.parsedWaveCenter.dy}px), progress t95=${liveDarkToLight.t95.rootProgress} -> t215=${liveDarkToLight.t215.rootProgress}`,
    )

    // Capture Desktop Exact Mid-Wave Screenshots:
    // 1) Dark -> Light at t = 115ms
    const shotDesk115 = path.join(SCREENSHOT_DIR, 'v8-desktop-wave-dark-to-light-115ms.png')
    const meta115 = await captureExactMidWaveScreenshot(deskPage, 115, shotDesk115)
    report.screenshots.desktopWaveDarkToLight115ms = shotDesk115

    // Reset to Dark cleanly, then capture 2) Dark -> Light at t = 225ms
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)
    const shotDesk225 = path.join(SCREENSHOT_DIR, 'v8-desktop-wave-dark-to-light-225ms.png')
    const meta225 = await captureExactMidWaveScreenshot(deskPage, 225, shotDesk225)
    report.screenshots.desktopWaveDarkToLight225ms = shotDesk225

    // Now in Light Mode -> capture 3) Light -> Dark at t = 160ms
    const shotDesk160 = path.join(SCREENSHOT_DIR, 'v8-desktop-wave-light-to-dark-160ms.png')
    const meta160 = await captureExactMidWaveScreenshot(deskPage, 160, shotDesk160)
    report.screenshots.desktopWaveLightToDark160ms = shotDesk160
    report.gate1RadialWave.desktopMidWaveCaptures = { meta115, meta225, meta160 }
    console.log('[OK] Captured 3 Desktop 1680x940 mid-wave PNGs (115ms, 225ms, 160ms)')

    // Gate 2A & Gate 3: Scroll to ShcarePcgMonitor, verify synchronous 'ngb-theme-sync' canvas repaint + Desktop Wave FPS
    await deskPage.evaluate(() => {
      const el = document.getElementById('projects')
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: 'instant' })
    })
    await deskPage.waitForTimeout(520)

    // Measure Desktop Wave FPS first (before heavy toDataURL base64 allocations trigger V8 GC)
    await deskPage.waitForTimeout(250)
    report.gate2WaveFps.desktop1680 = await measureWaveTransitionFps(
      deskPage,
      'Desktop 1680x940 Wave Transition (PCG visible)',
    )
    await deskPage.waitForTimeout(380)
    // Ensure we are in Dark Mode before testing Dark -> Light synchronous canvas repaint
    const curThemeBeforeSync = await deskPage.evaluate(() =>
      document.documentElement.getAttribute('data-theme'),
    )
    if (curThemeBeforeSync !== 'dark') {
      await deskPage.getByTestId('theme-toggle').click()
      await deskPage.waitForTimeout(580)
    }

    const syncCanvasProof = await deskPage.evaluate(async () => {
      const pcgCanvas = document.querySelectorAll('#projects canvas')[0]
      const ppgCanvas = document.querySelectorAll('#projects canvas')[1]
      if (!pcgCanvas || !ppgCanvas) throw new Error('Missing PCG/PPG canvases')

      const beforePcgUrl = pcgCanvas.toDataURL()
      let syncFiredTheme = null
      let duringSyncPcgUrl = null

      const onSync = (ev) => {
        syncFiredTheme = ev.detail
        duringSyncPcgUrl = pcgCanvas.toDataURL()
      }
      window.addEventListener('ngb-theme-sync', onSync, { once: true })

      document.querySelector('[data-testid="theme-toggle"]').click()
      await new Promise((r) => setTimeout(r, 580))

      return {
        syncFiredTheme,
        repaintedSynchronouslyBeforeSnapshot: Boolean(
          duringSyncPcgUrl && duringSyncPcgUrl !== beforePcgUrl,
        ),
        metaThemeColorAfter:
          document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
      }
    })
    assert(
      syncCanvasProof.syncFiredTheme === 'light' &&
        syncCanvasProof.repaintedSynchronouslyBeforeSnapshot === true &&
        syncCanvasProof.metaThemeColorAfter === '#e2ecf9',
      `Gate 3 Synchronous canvas repaint failed: ${JSON.stringify(syncCanvasProof)}`,
    )
    // Toggle back to Dark Mode and verify #040812 theme-color
    await deskPage.getByTestId('theme-toggle').click()
    await deskPage.waitForTimeout(580)
    const darkThemeColor = await deskPage.evaluate(
      () => document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
    )
    assert(darkThemeColor === '#040812', `Expected #040812 in Dark Mode, got ${darkThemeColor}`)
    report.gate3CanvasAndThemeColor = {
      ...syncCanvasProof,
      darkMetaThemeColor: darkThemeColor,
    }
    console.log('[OK] Gate 2A Desktop Wave FPS:', report.gate2WaveFps.desktop1680)
    console.log('[OK] Gate 3 Synchronous Canvas Repaint & <meta name="theme-color"> verified:', report.gate3CanvasAndThemeColor)

    // Gate 4A: Rapid Spam-Click Stress Test (8 clicks at 70ms intervals = 490ms < 600ms)
    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(520)

    const spamResult = await deskPage.evaluate(async () => {
      const startTheme = document.documentElement.getAttribute('data-theme')
      const btn = document.querySelector('[data-testid="theme-toggle"]')
      for (let i = 0; i < 8; i += 1) {
        btn.click()
        if (i < 7) {
          await new Promise((r) => setTimeout(r, 70))
        }
      }
      // Wait 610ms (< 650ms) after last click and verify 100% clean state
      await new Promise((r) => setTimeout(r, 610))
      const wave = document.getElementById('liquid-theme-wave')
      return {
        startTheme,
        finalTheme: document.documentElement.getAttribute('data-theme'),
        storedTheme: localStorage.getItem('ngb-liquid-glass-theme'),
        transitioningAttr: document.documentElement.getAttribute('data-theme-transitioning'),
        waveOpacity: wave ? Number(getComputedStyle(wave).opacity) : null,
        unhandledRejections: window.__unhandledRejections || [],
      }
    })
    assert(
      spamResult.unhandledRejections.length === 0,
      `Unhandled promise rejections during spam-click test: ${JSON.stringify(spamResult.unhandledRejections)}`,
    )
    assert(
      spamResult.transitioningAttr === null && spamResult.waveOpacity === 0,
      `Stuck transition state after 8 rapid clicks: ${JSON.stringify(spamResult)}`,
    )
    assert(
      spamResult.finalTheme === spamResult.storedTheme &&
        spamResult.finalTheme === spamResult.startTheme,
      `Theme/localStorage mismatch after 8 clicks: ${JSON.stringify(spamResult)}`,
    )
    console.log('[OK] Gate 4A 8-Click Rapid Spam Stress Test passed (0 rejections, 0 stuck attributes)')

    // Gate 4B: Keyboard Activation (`Enter` on focused [data-testid="theme-toggle"])
    await deskPage.getByTestId('theme-toggle').focus()
    await deskPage.keyboard.press('Enter')
    await deskPage.waitForTimeout(85)
    const kbWave = await deskPage.evaluate(() => {
      const btn = document.querySelector('[data-testid="theme-toggle"]')
      const br = btn.getBoundingClientRect()
      const btnCx = Number((br.left + br.width / 2).toFixed(2))
      const btnCy = Number((br.top + br.height / 2).toFixed(2))
      const rootAnim = document
        .getAnimations({ subtree: true })
        .find((a) => a.effect?.pseudoElement === '::view-transition-new(root)')
      return {
        btnCx,
        btnCy,
        active: Boolean(rootAnim),
        clip0: rootAnim ? String(rootAnim.effect.getKeyframes()[0]?.clipPath || '') : '',
      }
    })
    assert(kbWave.active, 'Keyboard Enter did not start ViewTransition radial wave!')
    const kbMatch = kbWave.clip0.match(/circle\(\s*[\d.]+px\s+at\s+([\d.]+)px\s+([\d.]+)px\s*\)/i)
    assert(
      kbMatch &&
        Math.abs(Number(kbMatch[1]) - kbWave.btnCx) <= 2 &&
        Math.abs(Number(kbMatch[2]) - kbWave.btnCy) <= 2,
      `Keyboard Enter wave epicenter mismatch: clip="${kbWave.clip0}" vs (${kbWave.btnCx}, ${kbWave.btnCy})`,
    )
    await deskPage.waitForTimeout(540)
    console.log('[OK] Gate 4B Keyboard Enter radial wave epicenter verified:', kbWave)

    // Gate 4C: Motion: Off (data-motion="off") instant switch (0 view-transition animations)
    await deskPage.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    })
    await deskPage.waitForTimeout(300)
    await deskPage.getByRole('button', { name: /Chuyển động: Bật|Motion: On/ }).click()
    await deskPage.waitForTimeout(120)
    const motionOffSwitch = await deskPage.evaluate(async () => {
      const motionAttr = document.documentElement.getAttribute('data-motion')
      const beforeTheme = document.documentElement.getAttribute('data-theme')
      document.querySelector('[data-testid="theme-toggle"]').click()
      await new Promise((r) => setTimeout(r, 25))
      const vtAnims = document
        .getAnimations({ subtree: true })
        .filter((a) => (a.effect?.pseudoElement || '').includes('view-transition')).length
      const afterTheme = document.documentElement.getAttribute('data-theme')
      return { motionAttr, beforeTheme, afterTheme, vtAnims }
    })
    assert(
      motionOffSwitch.motionAttr === 'off' &&
        motionOffSwitch.beforeTheme !== motionOffSwitch.afterTheme &&
        motionOffSwitch.vtAnims === 0,
      `Motion: Off did not bypass ViewTransition instantly! ${JSON.stringify(motionOffSwitch)}`,
    )
    // Restore Motion: On
    await deskPage.getByRole('button', { name: /Chuyển động: Tắt|Motion: Off/ }).click()
    await deskPage.waitForTimeout(150)
    report.gate4StressKeyboardMotionOff = {
      spam8Clicks: spamResult,
      keyboardEnter: kbWave,
      motionOffInstant: motionOffSwitch,
    }
    console.log('[OK] Gate 4C Motion: Off instant switch verified (0 active view-transition animations)')

    // Gate 5 (Desktop): Morphing Header + 32px Profile Icon + VI <-> EN Crossfade + Content Checks
    await deskPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await deskPage.waitForTimeout(560)
    const v7DesktopRegressions = await deskPage.evaluate(async () => {
      const bar = document.querySelector('[data-testid="morphing-header-bar"]')
      const shell = document.querySelector('[data-testid="header-glass-shell"]')
      const orb = document.querySelector('[data-testid="header-profile-orb"]')
      const svg = orb?.querySelector('svg')
      const topShellOpacity = Number(getComputedStyle(shell).opacity)
      const topWidth = Number(bar.getBoundingClientRect().width.toFixed(2))
      const topY = Number(bar.getBoundingClientRect().top.toFixed(2))
      const svgW = svg ? Number(svg.getBoundingClientRect().width.toFixed(2)) : 0
      const orbText = (orb?.textContent || '').trim()

      window.scrollTo({ top: 260, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 560))
      const scrolledShellOpacity = Number(getComputedStyle(shell).opacity)
      const scrolledWidth = Math.round(bar.getBoundingClientRect().width)
      const scrolledY = Math.round(bar.getBoundingClientRect().top)
      window.scrollTo({ top: 0, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 560))

      // Quick VI -> EN -> VI crossfade sanity
      const stage = document.querySelector('.lang-transition-stage')
      const langThumb = document.querySelector('[data-droplet-thumb="language-pill"]')
      document.querySelector('[data-droplet-track="language-pill"] [data-droplet-item="en"]').click()
      await new Promise((r) => setTimeout(r, 35))
      const switching = stage.classList.contains('is-switching')
      const glowing = langThumb.getAttribute('data-droplet-glowing') === 'true'
      await new Promise((r) => setTimeout(r, 420))
      const settledEn = document.documentElement.lang === 'en' && Number(getComputedStyle(stage).opacity) === 1

      // Step-scroll through page once so loading="lazy" internship photos decode before checking naturalWidth
      for (let y = 0; y <= document.body.scrollHeight; y += 480) {
        window.scrollTo({ top: y, behavior: 'instant' })
        await new Promise((r) => setTimeout(r, 40))
      }
      window.scrollTo({ top: 0, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 350))

      const bodyText = document.body.innerText || ''
      const harvard = (bodyText.match(/harvard/gi) || []).length
      const gpa = (bodyText.match(/\bgpa\b/gi) || []).length
      const emojis = (bodyText.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length
      const imgs = Array.from(document.querySelectorAll('img'))
      const allImgsOk = imgs.length >= 8 && imgs.every((i) => i.complete && i.naturalWidth > 0)

      return {
        topShellOpacity,
        topWidth,
        topY,
        scrolledShellOpacity,
        scrolledWidth,
        scrolledY,
        svgW,
        orbText,
        langSwitch: { switching, glowing, settledEn },
        harvard,
        gpa,
        emojis,
        imgCount: imgs.length,
        allImgsOk,
      }
    })
    assert(
      v7DesktopRegressions.topShellOpacity === 0 &&
        v7DesktopRegressions.topWidth >= 1580 &&
        v7DesktopRegressions.scrolledShellOpacity === 1 &&
        v7DesktopRegressions.scrolledWidth === 1280 &&
        v7DesktopRegressions.scrolledY === 16 &&
        v7DesktopRegressions.svgW >= 30 &&
        v7DesktopRegressions.orbText === '' &&
        v7DesktopRegressions.langSwitch.switching &&
        v7DesktopRegressions.langSwitch.glowing &&
        v7DesktopRegressions.langSwitch.settledEn &&
        v7DesktopRegressions.harvard === 0 &&
        v7DesktopRegressions.gpa === 0 &&
        v7DesktopRegressions.emojis === 0 &&
        v7DesktopRegressions.allImgsOk,
      `Gate 5 Desktop v7 regression detected: ${JSON.stringify(v7DesktopRegressions)}`,
    )
    await deskCtx.close()
    console.log('[OK] Gate 5 Desktop v7 regressions = 0')

    /* ========================================================================
       MOBILE 390x844 @ 3x DPR — Gate 1 Mobile Mid-Wave PNGs + Gate 2B Mobile Wave FPS + Gate 5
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
    await mob390Page.waitForTimeout(500)

    // Scroll Mobile 390x844 to Shcare PCG Monitor so mid-wave screenshot shows BOTH floating header orb + live PCG canvas wave repaint!
    await mob390Page.evaluate(() => {
      const pcg = document.getElementById('shcare-pcg-pill')
      const card = pcg?.closest('.liquid-glass')
      if (card) {
        const y = card.getBoundingClientRect().top + window.scrollY - 250
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
    })
    await mob390Page.waitForTimeout(480)

    // Capture Mobile 390 Dark -> Light at t = 150ms (over Shcare stage + PCG oscilloscope!)
    const shotMobDarkToLight = path.join(SCREENSHOT_DIR, 'v8-mobile-390-wave-dark-to-light-150ms.png')
    const mobMetaD2L = await captureExactMidWaveScreenshot(mob390Page, 150, shotMobDarkToLight)
    report.screenshots.mobile390WaveDarkToLight150ms = shotMobDarkToLight

    // Scroll Mobile 390x844 to Hero (scrollY = 0) and capture Light -> Dark at t = 150ms!
    await mob390Page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mob390Page.waitForTimeout(480)
    const shotMobLightToDark = path.join(SCREENSHOT_DIR, 'v8-mobile-390-wave-light-to-dark-150ms.png')
    const mobMetaL2D = await captureExactMidWaveScreenshot(mob390Page, 150, shotMobLightToDark)
    report.screenshots.mobile390WaveLightToDark150ms = shotMobLightToDark
    report.gate1RadialWave.mobile390MidWaveCaptures = { mobMetaD2L, mobMetaL2D }
    console.log('[OK] Captured 2 Mobile 390x844 @ 3x DPR mid-wave PNGs (150ms Dark->Light & Light->Dark)')

    // Gate 2B: Mobile 390x844 @ 3x DPR Live Wave FPS
    report.gate2WaveFps.mobile390Dpr3 = await measureWaveTransitionFps(
      mob390Page,
      'Mobile 390x844 @ 3x DPR Wave Transition',
    )
    console.log('[OK] Gate 2B Mobile 390x844 @ 3x DPR Wave FPS:', report.gate2WaveFps.mobile390Dpr3)

    const mob390Fit = await mob390Page.evaluate(() => {
      const segIds = ['language-pill', 'hardware-views', 'shcare-pcg-pill', 'project-filter', 'skills-filter']
      const maxSegH = Math.max(
        ...segIds.map((id) => document.getElementById(id)?.getBoundingClientRect().height || 0),
      )
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        maxSegH: Number(maxSegH.toFixed(2)),
      }
    })
    assert(
      mob390Fit.scrollWidth <= mob390Fit.clientWidth && mob390Fit.maxSegH <= 52,
      `Mobile 390x844 overflow or wrapped segment: ${JSON.stringify(mob390Fit)}`,
    )
    await mob390Ctx.close()

    /* ========================================================================
       MOBILE 360x800 @ 3x DPR — Gate 5 Zero Overflow + Single-Row Tracks + Wave Sanity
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
    await mob360Page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await mob360Page.evaluate(() => document.fonts.ready)
    await mob360Page.waitForTimeout(450)

    const mob360Wave = await measureLiveViewTransitionTelemetry(
      mob360Page,
      'Mobile 360x800 Radial Wave',
    )
    const mob360Fit = await mob360Page.evaluate(() => {
      const segIds = ['language-pill', 'hardware-views', 'shcare-pcg-pill', 'project-filter', 'skills-filter']
      const maxSegH = Math.max(
        ...segIds.map((id) => document.getElementById(id)?.getBoundingClientRect().height || 0),
      )
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        maxSegH: Number(maxSegH.toFixed(2)),
      }
    })
    assert(
      mob360Fit.scrollWidth <= mob360Fit.clientWidth && mob360Fit.maxSegH <= 52,
      `Mobile 360x800 overflow or wrapped segment: ${JSON.stringify(mob360Fit)}`,
    )
    await mob360Ctx.close()

    assert(consoleErrors.length === 0, `Console errors: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors: ${JSON.stringify(pageErrors)}`)

    report.gate5ZeroRegressions = {
      desktop1680: v7DesktopRegressions,
      mobile390Fit: mob390Fit,
      mobile360Fit: mob360Fit,
      mobile360WaveEpicenterDelta: mob360Wave.parsedWaveCenter,
      consoleErrors: 0,
      pageErrors: 0,
    }

    const reportPath = path.join(SCREENSHOT_DIR, 'qa_v8_report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8')
    console.log('\n=== ALL SPRINT V8 RADIAL LIQUID-WAVE THEME TRANSITION GATES PASSED ===')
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
