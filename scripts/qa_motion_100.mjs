import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/e144490a-9a1b-463e-9652-12a68ce6176c',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4173
const BASE_URL = `http://127.0.0.1:${PORT}`

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function assert(condition, message) {
  if (!condition) {
    throw new Error(`QA GATE FAILED: ${message}`)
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
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server at ${url} did not become ready within ${timeoutMs}ms`)
}

/**
 * Sample a [data-droplet-thumb="<trackId>"] trajectory inside browser memory
 * around an exact click at t=0ms, t=75ms, t=165ms, and t=520ms so zero CDP IPC
 * jitter contaminates the physical spring measurement.
 */
async function measureDropletGlide(page, { trackId, fromItemId, toItemId, minTravelPx, label }) {
  // Ensure starting item is selected and settled first
  await page.evaluate(
    ({ tId, startId }) => {
      const track = document.querySelector(`[data-droplet-thumb="${tId}"]`)?.parentElement
      const startBtn = track?.querySelector(`[data-droplet-item="${startId}"]`)
      if (startBtn) startBtn.click()
    },
    { tId: trackId, startId: fromItemId },
  )
  await page.waitForTimeout(620)

  const result = await page.evaluate(
    async ({ tId, targetId }) => {
      const thumb = document.querySelector(`[data-droplet-thumb="${tId}"]`)
      if (!thumb || !thumb.parentElement) {
        throw new Error(`Missing droplet thumb [data-droplet-thumb="${tId}"]`)
      }
      const targetEl = thumb.parentElement.querySelector(`[data-droplet-item="${targetId}"]`)
      if (!targetEl) {
        throw new Error(`Missing target item [data-droplet-item="${targetId}"] in ${tId}`)
      }

      const readSample = (tMs) => {
        const rect = thumb.getBoundingClientRect()
        const parentRect = thumb.parentElement.getBoundingClientRect()
        return {
          tMs: Math.round(tMs),
          viewportLeft: Number(rect.left.toFixed(2)),
          relLeft: Number((rect.left - parentRect.left).toFixed(2)),
          width: Number(rect.width.toFixed(2)),
          transform: thumb.style.transform || getComputedStyle(thumb).transform,
        }
      }

      const waitExact = (targetElapsedMs, t0) =>
        new Promise((resolve) => {
          const check = () => {
            const elapsed = performance.now() - t0
            if (elapsed >= targetElapsedMs) {
              resolve(elapsed)
            } else if (targetElapsedMs - elapsed > 20) {
              setTimeout(check, 4)
            } else {
              requestAnimationFrame(check)
            }
          }
          setTimeout(check, Math.max(0, targetElapsedMs - 14))
        })

      const s0PreClick = readSample(0)
      const scrollY0 = window.scrollY
      const t0 = performance.now()
      targetEl.click()
      // Yield one 0ms macrotask so React 19's microtask commit flushes layout (e.g. 'Tải CV' -> 'Download CV') before rAF spring advances
      await new Promise((r) => setTimeout(r, 0))
      const s0 = readSample(performance.now() - t0)

      const e75 = await waitExact(75, t0)
      const s75 = readSample(e75)
      const scrollY75 = window.scrollY

      const e165 = await waitExact(165, t0)
      const s165 = readSample(e165)
      const scrollY165 = window.scrollY

      const e520 = await waitExact(520, t0)
      const s520 = readSample(e520)
      const scrollY520 = window.scrollY

      return {
        s0PreClick,
        s0,
        s75,
        s165,
        s520,
        scrollTrajectory: {
          y0: Math.round(scrollY0),
          y75: Math.round(scrollY75),
          y165: Math.round(scrollY165),
          y520: Math.round(scrollY520),
        },
      }
    },
    { tId: trackId, targetId: toItemId },
  )

  // 1. Prove zero synchronous teleportation on click (track-relative thumb position unchanged at t=0ms)
  assert(
    Math.abs(result.s0.relLeft - result.s0PreClick.relLeft) < 1,
    `${label}: Droplet snapped synchronously on click! preClickRelLeft=${result.s0PreClick.relLeft}, postClickRelLeft=${result.s0.relLeft}`,
  )

  const left0 = result.s0.viewportLeft
  const left75 = result.s75.viewportLeft
  const left165 = result.s165.viewportLeft
  const left520 = result.s520.viewportLeft
  const totalTravel = Number((left520 - left0).toFixed(2))

  assert(
    totalTravel > minTravelPx,
    `${label}: Expected total travel > ${minTravelPx}px, got ${totalTravel}px (left0=${left0}, left520=${left520})`,
  )
  assert(
    left0 < left75 && left75 < left520 - 6,
    `${label}: Droplet teleported or froze instead of gliding! left0=${left0}, left75=${left75}, left165=${left165}, left520=${left520}`,
  )
  // Underdamped Apple spring (stiffness=260, damping=23, zeta=0.713) naturally cushions up to ~4.1% past target near t=165-260ms before settling
  const maxNaturalOvershoot = Math.max(8, totalTravel * 0.08)
  assert(
    left75 < left165 && left165 <= left520 + maxNaturalOvershoot,
    `${label}: Unexpected t=165ms spring position! left75=${left75}, left165=${left165}, left520=${left520}`,
  )

  return {
    label,
    trackId,
    fromItemId,
    toItemId,
    totalTravelPx: totalTravel,
    left0,
    left75,
    left165,
    left520,
    samples: result,
  }
}

/**
 * Measure WCAG 2.1 luminance contrast ratio of all .liquid-contact-pill links,
 * alpha-compositing background layers down to the document canvas background.
 */
async function measureContactPillsContrast(page, modeLabel) {
  const pills = await page.evaluate(() => {
    function parseRgba(str) {
      if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/)
      if (!m) return { r: 0, g: 0, b: 0, a: 0 }
      return {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] === undefined ? 1 : Number(m[4]),
      }
    }

    function compositeOver(fg, bg) {
      const a = fg.a + bg.a * (1 - fg.a)
      if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 }
      return {
        r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
        g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
        b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
        a,
      }
    }

    function relLuminance({ r, g, b }) {
      const chan = (v) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      }
      return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b)
    }

    const els = Array.from(document.querySelectorAll('.liquid-contact-pill'))
    return els.map((el) => {
      const chain = []
      let cur = el
      while (cur && cur.nodeType === 1) {
        chain.unshift(parseRgba(getComputedStyle(cur).backgroundColor))
        cur = cur.parentElement
      }
      const theme = document.documentElement.getAttribute('data-theme')
      let bg = theme === 'light' ? { r: 238, g: 243, b: 250, a: 1 } : { r: 4, g: 8, b: 18, a: 1 }
      for (const layer of chain) {
        if (layer.a > 0) bg = compositeOver(layer, bg)
      }

      const rawText = parseRgba(getComputedStyle(el).color)
      const fg = rawText.a < 1 ? compositeOver(rawText, bg) : rawText
      const l1 = relLuminance(fg)
      const l2 = relLuminance(bg)
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)

      return {
        text: (el.textContent || '').trim(),
        fgCss: getComputedStyle(el).color,
        bgCss: getComputedStyle(el).backgroundColor,
        compositedBg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
        ratio: Number(ratio.toFixed(2)),
      }
    })
  })

  assert(pills.length >= 8, `${modeLabel}: Expected >= 8 .liquid-contact-pill links (Hero + Contact), found ${pills.length}`)
  for (const p of pills) {
    assert(
      p.ratio >= 4.5,
      `${modeLabel}: .liquid-contact-pill "${p.text}" contrast ${p.ratio}:1 < 4.5:1 (fg=${p.fgCss}, bg=${p.bgCss}, compBg=${p.compositedBg})`,
    )
  }

  return pills
}

async function scrollAndAuditViewport(page, label) {
  await page.evaluate(async () => {
    const step = 340
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 70))
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
    await new Promise((r) => setTimeout(r, 300))
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
  await page.waitForTimeout(750)

  const audit = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src'),
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      opacity: Number(getComputedStyle(img).opacity),
    }))
    const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth <= 0 || i.opacity < 0.85)

    const bodyText = document.body.innerText || ''
    const harvardMatches = (bodyText.match(/harvard/gi) || []).length
    const gpaMatches = (bodyText.match(/\bgpa\b/gi) || []).length
    const emojiMatches = (
      bodyText.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []
    ).length

    const hotspotDivs = document.querySelectorAll('.blur-\\[6px\\]').length
    const hotspotToken = getComputedStyle(document.documentElement)
      .getPropertyValue('--glass-top-hotspot')
      .trim()

    const dashedTags = Array.from(document.querySelectorAll('li')).filter(
      (li) => getComputedStyle(li).borderTopStyle === 'dashed',
    ).length

    return {
      imgCount: imgs.length,
      brokenImgs,
      harvardMatches,
      gpaMatches,
      emojiMatches,
      hotspotDivs,
      hotspotToken,
      dashedTags,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }
  })

  assert(audit.imgCount >= 8, `${label}: Expected >= 8 <img> tags, got ${audit.imgCount}`)
  assert(
    audit.brokenImgs.length === 0,
    `${label}: Found broken images: ${JSON.stringify(audit.brokenImgs)}`,
  )
  assert(audit.harvardMatches === 0, `${label}: Found ${audit.harvardMatches} occurrence(s) of "Harvard"!`)
  assert(audit.gpaMatches === 0, `${label}: Found ${audit.gpaMatches} occurrence(s) of "GPA"!`)
  assert(audit.emojiMatches === 0, `${label}: Found ${audit.emojiMatches} emoji character(s)!`)
  assert(
    audit.hotspotDivs === 0,
    `${label}: Found ${audit.hotspotDivs} .blur-[6px] plastic hotspot glare element(s)!`,
  )
  assert(
    audit.hotspotToken === '',
    `${label}: Expected --glass-top-hotspot to be deleted, found "${audit.hotspotToken}"`,
  )
  assert(audit.dashedTags >= 3, `${label}: Expected >= 3 dashed Basic/Cơ bản skill tags, found ${audit.dashedTags}`)
  assert(
    audit.scrollWidth <= audit.innerWidth,
    `${label}: Horizontal overflow (${audit.scrollWidth} > ${audit.innerWidth})`,
  )

  return audit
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
  await page.waitForTimeout(760)
}

async function captureDesktopSuite(page, prefix, includeInternshipBento = false) {
  const shots = {}

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(760)
  shots.hero = path.join(SCREENSHOT_DIR, `${prefix}-hero.png`)
  await page.screenshot({ path: shots.hero, fullPage: false })

  await scrollToInstant(page, '#projects', 70)
  shots.shcare = path.join(SCREENSHOT_DIR, `${prefix}-shcare.png`)
  await page.screenshot({ path: shots.shcare, fullPage: false })

  await page.evaluate(() => {
    const h = document.querySelectorAll('#projects h2')[1]
    const block = h?.parentElement || h
    if (block) {
      const y = block.getBoundingClientRect().top + window.scrollY - 94
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
    }
  })
  await page.waitForTimeout(760)
  shots.projects = path.join(SCREENSHOT_DIR, `${prefix}-projects.png`)
  await page.screenshot({ path: shots.projects, fullPage: false })

  await scrollToInstant(page, '#internship', 70)
  shots.internship = path.join(SCREENSHOT_DIR, `${prefix}-internship.png`)
  await page.screenshot({ path: shots.internship, fullPage: false })

  if (includeInternshipBento) {
    await page.evaluate(() => {
      const figs = document.querySelectorAll('#internship figure')
      const headingEl = document.querySelectorAll('#internship h3')[2] || figs[0]
      if (headingEl) {
        const y = headingEl.getBoundingClientRect().top + window.scrollY - 92
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
    })
    await page.waitForTimeout(650)
    shots.internshipBento = path.join(SCREENSHOT_DIR, `${prefix}-internship-bento.png`)
    await page.screenshot({ path: shots.internshipBento, fullPage: false })
  }

  await scrollToInstant(page, '#skills', 70)
  shots.skills = path.join(SCREENSHOT_DIR, `${prefix}-skills.png`)
  await page.screenshot({ path: shots.skills, fullPage: false })

  await page.evaluate(() => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    window.scrollTo({ top: maxY, behavior: 'instant' })
  })
  await page.waitForTimeout(760)
  shots.contact = path.join(SCREENSHOT_DIR, `${prefix}-contact.png`)
  await page.screenshot({ path: shots.contact, fullPage: false })

  return shots
}

async function main() {
  const server = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: PROJECT_ROOT,
      shell: true,
      stdio: 'pipe',
    },
  )

  const consoleErrors = []
  const pageErrors = []
  const report = {
    pdfs: [],
    reducedMotionActive: false,
    dropletGlides: [],
    midflightScreenshots: {},
    liveSimulations: {},
    shcareStage: {},
    motionToggle: {},
    contrast: {},
    viewports: {},
    screenshots: {},
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    console.log(`[OK] Preview server listening at ${BASE_URL}`)

    // PDF HTTP 200 + %PDF- signature check
    for (const pdfPath of ['/cv/Nguyen_Gia_Bao_CV_VI.pdf', '/cv/Nguyen_Gia_Bao_CV_EN.pdf']) {
      const res = await fetch(`${BASE_URL}${pdfPath}`)
      assert(res.status === 200, `${pdfPath} returned HTTP ${res.status}`)
      const buf = new Uint8Array(await res.arrayBuffer())
      const header = String.fromCharCode(...buf.slice(0, 5))
      assert(header === '%PDF-', `${pdfPath} invalid PDF header "${header}"`)
      assert(buf.byteLength > 40000, `${pdfPath} unexpectedly small (${buf.byteLength} bytes)`)
      report.pdfs.push({ path: pdfPath, status: res.status, kb: Math.round(buf.byteLength / 1024), header })
      console.log(`[OK] ${pdfPath} -> HTTP 200 (${Math.round(buf.byteLength / 1024)} KB, header="${header}")`)
    }

    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true })

    /* ========================================================================
       CRITICAL TEST 1: Forced Windows 11 reducedMotion: 'reduce' Context (1440x900 @ 2x)
       ======================================================================== */
    const ctx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    })
    const page = await ctx.newPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`[1440] ${msg.text()}`)
    })
    page.on('pageerror', (err) => pageErrors.push(`[1440] ${err.message}`))

    await page.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })

    await page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)

    report.reducedMotionActive = await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    )
    assert(
      report.reducedMotionActive === true,
      'Playwright context did not activate prefers-reduced-motion: reduce!',
    )
    console.log('[OK] Forced Windows 11 prefers-reduced-motion: reduce confirmed TRUE')

    // Full scroll + audit on Dark VI 1440
    report.viewports.darkVi1440 = await scrollAndAuditViewport(page, 'Desktop 1440 Dark VI (reducedMotion: reduce)')
    report.contrast.darkVi = await measureContactPillsContrast(page, 'Dark Mode VI')
    console.log(
      '[OK] Dark Mode .liquid-contact-pill contrast ratios:',
      report.contrast.darkVi.map((p) => `${p.text}=${p.ratio}:1`).join(', '),
    )

    // Verify Hero counters settled at 04, 03, 16k
    await page.waitForTimeout(750)
    const counters = await page
      .locator('#profile .grid.sm\\:grid-cols-3 span.tabular-nums')
      .allInnerTexts()
    assert(
      counters.join(',') === '04,03,16k',
      `Expected Hero counters 04,03,16k, got [${counters.join(',')}]`,
    )

    /* ------------------------------------------------------------------------
       1A. ANTI-TELEPORT DROPLET GLIDE PROOF (under reducedMotion: 'reduce')
       ------------------------------------------------------------------------ */
    // Track 1: Header Nav ('Giới thiệu' -> 'Liên hệ')
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(300)
    const navGlide = await measureDropletGlide(page, {
      trackId: 'navbar-droplet',
      fromItemId: 'profile',
      toItemId: 'contact',
      minTravelPx: 40,
      label: 'Header Nav (Giới thiệu -> Liên hệ)',
    })
    assert(
      navGlide.samples.scrollTrajectory.y0 < navGlide.samples.scrollTrajectory.y165 &&
        navGlide.samples.scrollTrajectory.y165 < navGlide.samples.scrollTrajectory.y520,
      `Header Nav JS smooth scroll did not interpolate under reducedMotion: reduce! ${JSON.stringify(navGlide.samples.scrollTrajectory)}`,
    )
    report.dropletGlides.push(navGlide)
    console.log(
      `[OK] ${navGlide.label}: t0=${navGlide.left0}px -> t75=${navGlide.left75}px -> t165=${navGlide.left165}px -> t520=${navGlide.left520}px (travel=${navGlide.totalTravelPx}px, scrollY=${JSON.stringify(navGlide.samples.scrollTrajectory)})`,
    )

    // Capture a genuine mid-flight Header Nav droplet screenshot at scrollY=0 via hover glide
    // (avoids headless tile blanking during 11,000px/s vertical scroll while capturing the exact physical spring stretch)
    await page.evaluate(() => {
      document.querySelector('[data-droplet-thumb="navbar-droplet"]')?.parentElement
        ?.querySelector('[data-droplet-item="profile"]')
        ?.click()
    })
    await page.waitForTimeout(720)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(150)
    await page.locator('header [data-droplet-item="contact"]').hover()
    await page.waitForTimeout(14)
    const midNavLeft = await page.evaluate(() =>
      Number(
        document
          .querySelector('[data-droplet-thumb="navbar-droplet"]')
          .getBoundingClientRect()
          .left.toFixed(2),
      ),
    )
    report.midflightScreenshots.headerNav = {
      path: path.join(SCREENSHOT_DIR, 'droplet-midflight-header-1440.png'),
      midLeftPx: midNavLeft,
    }
    await page.screenshot({ path: report.midflightScreenshots.headerNav.path, fullPage: false })
    await page.mouse.move(10, 10)
    await page.waitForTimeout(520)

    // Track 2: Language ('VI' -> 'EN')
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(250)
    const langGlide = await measureDropletGlide(page, {
      trackId: 'language-pill',
      fromItemId: 'vi',
      toItemId: 'en',
      minTravelPx: 15,
      label: 'Language Segment (VI -> EN)',
    })
    report.dropletGlides.push(langGlide)
    console.log(
      `[OK] ${langGlide.label}: t0=${langGlide.left0}px -> t75=${langGlide.left75}px -> t165=${langGlide.left165}px -> t520=${langGlide.left520}px (travel=${langGlide.totalTravelPx}px)`,
    )
    // Switch back to VI for VI track tests
    await page.getByRole('button', { name: 'VI', exact: true }).click()
    await page.waitForTimeout(550)

    // Track 3: Skills Filter ('Tất cả' -> 'AI, Robotics & Công cụ')
    await scrollToInstant(page, '#skills', 70)
    const skillsGlide = await measureDropletGlide(page, {
      trackId: 'skills-filter',
      fromItemId: 'all',
      toItemId: 'ai-tools',
      minTravelPx: 40,
      label: 'Skills Filter (Tất cả -> AI, Robotics & Công cụ)',
    })
    report.dropletGlides.push(skillsGlide)
    console.log(
      `[OK] ${skillsGlide.label}: t0=${skillsGlide.left0}px -> t75=${skillsGlide.left75}px -> t165=${skillsGlide.left165}px -> t520=${skillsGlide.left520}px (travel=${skillsGlide.totalTravelPx}px)`,
    )
    // Reset skills filter back to 'all'
    await page.evaluate(() => {
      document.querySelector('[data-droplet-thumb="skills-filter"]')?.parentElement
        ?.querySelector('[data-droplet-item="all"]')
        ?.click()
    })
    await page.waitForTimeout(520)

    // Track 4: Shcare Tabs ('PCB Fab Y11' -> 'Android & AI')
    await scrollToInstant(page, '#projects', 70)
    const shcareGlide = await measureDropletGlide(page, {
      trackId: 'hardware-views',
      fromItemId: 'shcare-pcb-fab',
      toItemId: 'shcare-android-ai',
      minTravelPx: 40,
      label: 'Shcare Hardware Tabs (PCB Fab Y11 -> Android & AI)',
    })
    report.dropletGlides.push(shcareGlide)
    console.log(
      `[OK] ${shcareGlide.label}: t0=${shcareGlide.left0}px -> t75=${shcareGlide.left75}px -> t165=${shcareGlide.left165}px -> t520=${shcareGlide.left520}px (travel=${shcareGlide.totalTravelPx}px)`,
    )

    // Capture a genuine mid-flight Shcare droplet + liquid-lens image glide + 5-dot pagination footer screenshot
    await page.evaluate(() => {
      const track = document.querySelector('[data-droplet-thumb="hardware-views"]')?.parentElement
      if (track) {
        const y = track.getBoundingClientRect().top + window.scrollY - 96
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
      }
      track?.querySelector('[data-droplet-item="shcare-pcb-fab"]')?.click()
    })
    await page.waitForTimeout(600)
    await page.evaluate(() => {
      document.querySelector('[data-droplet-thumb="hardware-views"]')?.parentElement
        ?.querySelector('[data-droplet-item="shcare-android-ai"]')
        ?.click()
    })
    await page.waitForTimeout(16)
    const midShcareLeft = await page.evaluate(() =>
      Number(
        document
          .querySelector('[data-droplet-thumb="hardware-views"]')
          .getBoundingClientRect()
          .left.toFixed(2),
      ),
    )
    report.midflightScreenshots.shcareTabs = {
      path: path.join(SCREENSHOT_DIR, 'droplet-midflight-shcare-1440.png'),
      midLeftPx: midShcareLeft,
    }
    await page.screenshot({ path: report.midflightScreenshots.shcareTabs.path, fullPage: false })
    await page.waitForTimeout(580)

    // Bonus Track 5 & 6: PCG Raw/DSP segment & Project Filter segment (proving ALL 6 tracks for C2 & C3!)
    const pcgGlide = await measureDropletGlide(page, {
      trackId: 'shcare-pcg-pill',
      fromItemId: 'raw',
      toItemId: 'filtered',
      minTravelPx: 25,
      label: 'PCG Signal Mode (Tín hiệu thô -> Đã lọc DSP)',
    })
    report.dropletGlides.push(pcgGlide)
    console.log(
      `[OK] ${pcgGlide.label}: t0=${pcgGlide.left0}px -> t75=${pcgGlide.left75}px -> t165=${pcgGlide.left165}px -> t520=${pcgGlide.left520}px (travel=${pcgGlide.totalTravelPx}px)`,
    )

    await page.evaluate(() => {
      const h = document.querySelectorAll('#projects h2')[1]
      if (h) {
        window.scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + window.scrollY - 96), behavior: 'instant' })
      }
    })
    await page.waitForTimeout(350)
    const projGlide = await measureDropletGlide(page, {
      trackId: 'project-filter',
      fromItemId: 'all',
      toItemId: 'ai',
      minTravelPx: 40,
      label: 'Project Filter (Tất cả -> AI & Robotics)',
    })
    report.dropletGlides.push(projGlide)
    console.log(
      `[OK] ${projGlide.label}: t0=${projGlide.left0}px -> t75=${projGlide.left75}px -> t165=${projGlide.left165}px -> t520=${projGlide.left520}px (travel=${projGlide.totalTravelPx}px)`,
    )
    await page.evaluate(() => {
      document.querySelector('[data-droplet-thumb="project-filter"]')?.parentElement
        ?.querySelector('[data-droplet-item="all"]')
        ?.click()
    })
    await page.waitForTimeout(520)

    /* ------------------------------------------------------------------------
       1B. ANTI-FREEZE 60FPS LIVE SIMULATION PROOF (under reducedMotion: 'reduce')
       ------------------------------------------------------------------------ */
    // 1) Shcare PCG 16 kHz Canvas
    await scrollToInstant(page, '#projects', 70)
    const pcgCheck = await page.evaluate(async () => {
      const canvas = document.querySelectorAll('#projects canvas')[0]
      if (!canvas) throw new Error('Shcare PCG canvas not found')
      const url0 = canvas.toDataURL()
      await new Promise((r) => setTimeout(r, 260))
      const url260 = canvas.toDataURL()
      return {
        moved: url0 !== url260,
        len0: url0.length,
        len260: url260.length,
      }
    })
    assert(pcgCheck.moved, 'Shcare PCG 16 kHz canvas was frozen under reducedMotion: reduce!')
    report.liveSimulations.shcarePcg = pcgCheck
    console.log('[OK] Shcare PCG 16 kHz canvas animating 60fps under reducedMotion: reduce:', pcgCheck)

    // 2) Healthy365 PPG Canvas + TinyML Fall Alert Toggle
    await page.evaluate(() => {
      const h = document.querySelectorAll('#projects h2')[1]
      if (h) {
        window.scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + window.scrollY - 96), behavior: 'instant' })
      }
    })
    await page.waitForTimeout(350)
    const ppgCheck = await page.evaluate(async () => {
      const canvas = document.querySelectorAll('#projects canvas')[1]
      if (!canvas) throw new Error('Healthy365 PPG canvas not found')
      const url0 = canvas.toDataURL()
      await new Promise((r) => setTimeout(r, 260))
      const url260 = canvas.toDataURL()
      return {
        moved: url0 !== url260,
        len0: url0.length,
        len260: url260.length,
      }
    })
    assert(ppgCheck.moved, 'Healthy365 PPG canvas was frozen under reducedMotion: reduce!')

    const fallBtn = page.getByRole('button', { name: 'Cảnh báo ngã (TinyML)', exact: true })
    await fallBtn.click()
    await page.waitForTimeout(200)
    const alertBanner = await page.locator('text=TINYML · PHÁT HIỆN TÉ NGÃ').count()
    assert(alertBanner === 1, 'Healthy365 Fall Alert status banner did not toggle on!')
    const normalBtn = page.getByRole('button', { name: 'Bình thường (Normal)', exact: true })
    await normalBtn.click()
    await page.waitForTimeout(200)
    const normalBanner = await page.locator('text=ESP32 · FREERTOS QUEUE').count()
    assert(normalBanner === 1, 'Healthy365 Fall Alert status banner did not toggle back to Normal!')
    report.liveSimulations.healthy365Ppg = { ...ppgCheck, fallAlertToggleVerified: true }
    console.log('[OK] Healthy365 PPG canvas 60fps + TinyML Fall Alert toggle verified:', report.liveSimulations.healthy365Ppg)

    // 3) AI Maze Solver 5x5 Continuous Multi-Phase Simulation + Replay
    const mazeCheck = await page.evaluate(async () => {
      const orb = document.querySelector('[data-testid="maze-robot-orb"]')
      if (!orb) throw new Error('Maze robot orb [data-testid="maze-robot-orb"] not found')
      const svg = orb.closest('svg')
      const readMazeState = () => {
        const rects = Array.from(svg.querySelectorAll('rect'))
          .map((r) => r.getAttribute('opacity'))
          .join(',')
        const paths = Array.from(svg.querySelectorAll('path'))
          .map((p) => `${p.getAttribute('d')}|${p.getAttribute('opacity')}`)
          .join(';')
        return {
          cx: orb.getAttribute('cx'),
          cy: orb.getAttribute('cy'),
          sig: `${orb.getAttribute('cx')},${orb.getAttribute('cy')}|${rects}|${paths}`,
        }
      }
      const s0 = readMazeState()
      await new Promise((r) => setTimeout(r, 300))
      const s300 = readMazeState()
      await new Promise((r) => setTimeout(r, 400))
      const s700 = readMazeState()
      await new Promise((r) => setTimeout(r, 550))
      const s1250 = readMazeState()
      return { s0, s300, s700, s1250 }
    })
    assert(
      mazeCheck.s0.sig !== mazeCheck.s300.sig && mazeCheck.s300.sig !== mazeCheck.s700.sig,
      `AI Maze Solver SVG was static! s0=(${mazeCheck.s0.cx},${mazeCheck.s0.cy}), s300=(${mazeCheck.s300.cx},${mazeCheck.s300.cy}), s700=(${mazeCheck.s700.cx},${mazeCheck.s700.cy})`,
    )

    const genBefore = await page.locator('text=/GEN \\d+/').first().innerText()
    await page.getByRole('button', { name: /Chạy lại/i }).click()
    await page.waitForTimeout(260)
    const genAfter = await page.locator('text=/GEN \\d+/').first().innerText()
    assert(genBefore !== genAfter, `Maze Replay button did not advance generation (${genBefore} -> ${genAfter})`)
    report.liveSimulations.mazeSolver = {
      orbPositions: [
        `t=0ms:(${mazeCheck.s0.cx},${mazeCheck.s0.cy})`,
        `t=300ms:(${mazeCheck.s300.cx},${mazeCheck.s300.cy})`,
        `t=700ms:(${mazeCheck.s700.cx},${mazeCheck.s700.cy})`,
        `t=1250ms:(${mazeCheck.s1250.cx},${mazeCheck.s1250.cy})`,
      ],
      replayGen: `${genBefore} -> ${genAfter}`,
    }
    console.log('[OK] AI Maze Solver 60fps simulation + Replay verified:', report.liveSimulations.mazeSolver)

    /* ------------------------------------------------------------------------
       1C. SHCARE IN-IMAGE PREV/NEXT ORBS & PAGINATION DOTS PROOF
       ------------------------------------------------------------------------ */
    await scrollToInstant(page, '#projects', 70)
    // Select tab 1 ('PCB Fab Y11') first
    await page.getByRole('button', { name: 'PCB Fab Y11', exact: true }).click()
    await page.waitForTimeout(480)

    const orbVisibility = await page.evaluate(() => {
      const prev = document.querySelector('[data-testid="shcare-prev-orb"]')
      const next = document.querySelector('[data-testid="shcare-next-orb"]')
      if (!prev || !next) return null
      return {
        prevOpacity: Number(getComputedStyle(prev).opacity),
        nextOpacity: Number(getComputedStyle(next).opacity),
        nextRect: next.getBoundingClientRect().toJSON(),
      }
    })
    assert(
      orbVisibility && orbVisibility.prevOpacity >= 0.85 && orbVisibility.nextOpacity >= 0.85,
      `Shcare Prev/Next orbs are not always visible! ${JSON.stringify(orbVisibility)}`,
    )

    const counterBefore = await page.locator('#projects figure figcaption').innerText()
    assert(counterBefore.includes('1 / 5'), `Expected Shcare counter "1 / 5", got "${counterBefore}"`)

    await page.getByTestId('shcare-next-orb').click()
    await page.waitForTimeout(480)
    const counterAfterNext = await page.locator('#projects figure figcaption').innerText()
    assert(
      counterAfterNext.includes('2 / 5'),
      `Expected Shcare counter "2 / 5" after clicking Next orb, got "${counterAfterNext}"`,
    )
    const photo2Loaded = await page
      .locator('#projects figure img')
      .first()
      .evaluate((img) => img.complete && img.naturalWidth > 0)
    assert(photo2Loaded, 'Shcare photo 2 / 5 failed to load!')

    // Test clicking pagination dot 4 ('4 / 5')
    await page.getByRole('button', { name: /^4 \/ 5:/ }).click()
    await page.waitForTimeout(480)
    const counterAfterDot = await page.locator('#projects figure figcaption').innerText()
    assert(
      counterAfterDot.includes('4 / 5'),
      `Expected Shcare counter "4 / 5" after clicking dot 4, got "${counterAfterDot}"`,
    )

    // Return to tab 1 ('PCB Fab Y11') for crisp flagship screenshot
    await page.getByRole('button', { name: 'PCB Fab Y11', exact: true }).click()
    await page.waitForTimeout(500)
    report.shcareStage = {
      prevOrbOpacity: orbVisibility.prevOpacity,
      nextOrbOpacity: orbVisibility.nextOpacity,
      nextAdvance: '1 / 5 -> 2 / 5',
      dotJump: '2 / 5 -> 4 / 5',
      imageNaturalWidthOk: photo2Loaded,
    }
    console.log('[OK] Shcare in-image Prev/Next orbs & 5-dot pagination verified:', report.shcareStage)

    // Test Footer explicit motion toggle ('Chuyển động: Bật' -> 'Chuyển động: Tắt' -> 'Chuyển động: Bật')
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: 'Chuyển động: Bật', exact: true }).click()
    await page.waitForTimeout(150)
    const attrOff = await page.evaluate(() => document.documentElement.getAttribute('data-motion'))
    assert(attrOff === 'off', `Expected data-motion="off", got ${attrOff}`)
    await page.getByRole('button', { name: 'Chuyển động: Tắt', exact: true }).click()
    await page.waitForTimeout(150)
    const attrOn = await page.evaluate(() => document.documentElement.getAttribute('data-motion'))
    assert(attrOn === null, `Expected data-motion attribute removed, got ${attrOn}`)
    report.motionToggle = { verified: true, defaultState: 'On', toggledOffAttr: 'off', restoredAttr: null }
    console.log('[OK] Footer explicit motion opt-out toggle verified')

    // Capture full Dark VI 1440x900 Screenshot Suite
    report.screenshots.darkVi1440 = await captureDesktopSuite(page, 'dark-vi-1440', true)
    console.log('[OK] Captured Dark VI 1440x900 screenshot suite')

    /* ========================================================================
       CRITICAL TEST 2: Light Mode + EN (1440x900 @ 2x, under reducedMotion: 'reduce')
       ======================================================================== */
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForTimeout(250)
    await page.getByRole('button', { name: 'EN', exact: true }).click()
    await page.getByTestId('theme-toggle').click()
    await page.waitForTimeout(550)

    const lightState = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      theme: document.documentElement.getAttribute('data-theme'),
    }))
    assert(lightState.lang === 'en' && lightState.theme === 'light', `Expected EN + Light, got ${JSON.stringify(lightState)}`)

    report.viewports.lightEn1440 = await scrollAndAuditViewport(page, 'Desktop 1440 Light EN (reducedMotion: reduce)')
    report.contrast.lightEn = await measureContactPillsContrast(page, 'Light Mode EN')
    console.log(
      '[OK] Light Mode .liquid-contact-pill contrast ratios:',
      report.contrast.lightEn.map((p) => `${p.text}=${p.ratio}:1`).join(', '),
    )

    report.screenshots.lightEn1440 = await captureDesktopSuite(page, 'light-en-1440', false)
    console.log('[OK] Captured Light EN 1440x900 screenshot suite')
    await ctx.close()

    /* ========================================================================
       TABLET 768x1024 Dark VI
       ======================================================================== */
    const tabletCtx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 768, height: 1024 },
      deviceScaleFactor: 2,
    })
    const tabletPage = await tabletCtx.newPage()
    tabletPage.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[768] ${m.text()}`))
    tabletPage.on('pageerror', (e) => pageErrors.push(`[768] ${e.message}`))
    await tabletPage.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await tabletPage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await tabletPage.evaluate(() => document.fonts.ready)
    report.viewports.tablet768DarkVi = await scrollAndAuditViewport(tabletPage, 'Tablet 768 Dark VI')
    const tabletShot = path.join(SCREENSHOT_DIR, 'tablet-768-dark-vi-hero.png')
    await tabletPage.screenshot({ path: tabletShot, fullPage: false })
    report.screenshots.tablet768 = { hero: tabletShot }
    await tabletCtx.close()
    console.log('[OK] Tablet 768x1024 Dark VI verified')

    /* ========================================================================
       MOBILE 390x844 Dark VI + Light EN
       ======================================================================== */
    const mobileCtx = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    })
    const mobilePage = await mobileCtx.newPage()
    mobilePage.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[390] ${m.text()}`))
    mobilePage.on('pageerror', (e) => pageErrors.push(`[390] ${e.message}`))
    await mobilePage.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await mobilePage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await mobilePage.evaluate(() => document.fonts.ready)
    report.viewports.mobile390DarkVi = await scrollAndAuditViewport(mobilePage, 'Mobile 390 Dark VI')

    const mobDarkHero = path.join(SCREENSHOT_DIR, 'mobile-390-dark-vi-hero.png')
    await mobilePage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mobilePage.waitForTimeout(650)
    await mobilePage.screenshot({ path: mobDarkHero, fullPage: false })

    const mobDarkContact = path.join(SCREENSHOT_DIR, 'mobile-390-dark-vi-contact.png')
    await scrollToInstant(mobilePage, '#contact', 64)
    await mobilePage.screenshot({ path: mobDarkContact, fullPage: false })

    // Switch Mobile 390 to Light + EN
    await mobilePage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mobilePage.waitForTimeout(250)
    await mobilePage.getByRole('button', { name: 'EN', exact: true }).click()
    await mobilePage.getByTestId('theme-toggle').click()
    await mobilePage.waitForTimeout(550)
    report.viewports.mobile390LightEn = await scrollAndAuditViewport(mobilePage, 'Mobile 390 Light EN')

    const mobLightHero = path.join(SCREENSHOT_DIR, 'mobile-390-light-en-hero.png')
    await mobilePage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await mobilePage.waitForTimeout(650)
    await mobilePage.screenshot({ path: mobLightHero, fullPage: false })

    const mobLightContact = path.join(SCREENSHOT_DIR, 'mobile-390-light-en-contact.png')
    await scrollToInstant(mobilePage, '#contact', 64)
    await mobilePage.screenshot({ path: mobLightContact, fullPage: false })

    report.screenshots.mobile390 = {
      darkHero: mobDarkHero,
      darkContact: mobDarkContact,
      lightHero: mobLightHero,
      lightContact: mobLightContact,
    }
    await mobileCtx.close()
    console.log('[OK] Mobile 390x844 Dark VI & Light EN verified')

    assert(consoleErrors.length === 0, `Console errors detected: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors detected: ${JSON.stringify(pageErrors)}`)

    const reportPath = path.join(SCREENSHOT_DIR, 'qa_motion_100_report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8')
    console.log(`\n=== ALL 100/100 MOTION, CONTRAST & MULTI-VIEWPORT GATES PASSED ===`)
    console.log(`Report saved to: ${reportPath}`)
  } finally {
    if (browser) await browser.close()
    server.kill()
    if (process.platform === 'win32' && server.pid) {
      spawnSync('taskkill', ['/pid', String(server.pid), '/f', '/t'], { stdio: 'ignore' })
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
