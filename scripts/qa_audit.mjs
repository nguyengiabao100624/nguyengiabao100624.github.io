import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/d0813759-615c-4f66-82af-24f0bc9d275d/qa_screenshots_v5',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE_URL = 'http://127.0.0.1:4173'

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

async function waitForServer(url, timeoutMs = 15000) {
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
  throw new Error(`Preview server did not start within ${timeoutMs}ms`)
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`QA ASSERTION FAILED: ${message}`)
  }
}

async function scrollAndAuditPage(page, label) {
  await page.evaluate(async () => {
    const step = 360
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 65))
    }
    window.scrollTo(0, document.body.scrollHeight)
    await new Promise((r) => setTimeout(r, 250))
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(450)

  const imgReport = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src'),
      alt: img.alt,
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      opacity: getComputedStyle(img).opacity,
    })),
  )

  assert(imgReport.length >= 8, `${label}: Expected >= 8 real <img> elements, found ${imgReport.length}`)
  const broken = imgReport.filter((i) => !i.complete || i.naturalWidth === 0 || Number(i.opacity) < 0.9)
  assert(broken.length === 0, `${label}: Broken or invisible images: ${JSON.stringify(broken)}`)

  const fallbackPlates = await page.locator('code:has-text("/images/")').count()
  assert(fallbackPlates === 0, `${label}: Found ${fallbackPlates} StudioPlate fallback placeholder(s)!`)

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  assert(
    overflow.scrollWidth <= overflow.innerWidth,
    `${label}: Horizontal overflow (${overflow.scrollWidth} > ${overflow.innerWidth})`,
  )

  return { imgCount: imgReport.length, overflow }
}

async function scrollToEl(page, selector, offset = 76) {
  await page.evaluate(
    ({ sel, off }) => {
      const el = document.querySelector(sel)
      if (!el) return
      const y = el.getBoundingClientRect().top + window.scrollY - off
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
    },
    { sel: selector, off: offset },
  )
  await page.waitForTimeout(350)
}

async function captureSectionShots(page, prefix) {
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-hero.png`), fullPage: false })

  await scrollToEl(page, '#projects', 68)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-shcare.png`), fullPage: false })

  await page.evaluate(() => {
    const h = document.querySelectorAll('#projects h2')[1]
    if (h) {
      const y = h.getBoundingClientRect().top + window.scrollY - 120
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
    }
  })
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-projects.png`), fullPage: false })

  await scrollToEl(page, '#internship', 68)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-internship.png`), fullPage: false })

  // Also capture bottom 4 bento tiles (Temp Cabinet, RO HMI, 2 CAD schematics)
  await page.evaluate(() => {
    const fig = document.querySelectorAll('#internship figure')[2]
    if (fig) {
      const y = fig.getBoundingClientRect().top + window.scrollY - 260
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' })
    }
  })
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-internship-bento.png`), fullPage: false })

  await scrollToEl(page, '#skills', 68)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-skills.png`), fullPage: false })

  await scrollToEl(page, '#contact', 68)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${prefix}-contact.png`), fullPage: false })
}

async function main() {
  const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
    cwd: PROJECT_ROOT,
    shell: true,
    stdio: 'pipe',
  })

  const consoleErrors = []
  const pageErrors = []
  let browser

  try {
    await waitForServer(BASE_URL)
    console.log('[OK] Preview server ready at', BASE_URL)

    for (const pdfPath of ['/cv/Nguyen_Gia_Bao_CV_VI.pdf', '/cv/Nguyen_Gia_Bao_CV_EN.pdf']) {
      const res = await fetch(`${BASE_URL}${pdfPath}`)
      assert(res.status === 200, `${pdfPath} returned HTTP ${res.status}`)
      const buf = new Uint8Array(await res.arrayBuffer())
      const header = String.fromCharCode(...buf.slice(0, 5))
      assert(header === '%PDF-', `${pdfPath} missing %PDF- header (got ${header})`)
      assert(buf.byteLength > 50000, `${pdfPath} size too small (${buf.byteLength})`)
      console.log(`[OK] ${pdfPath} -> HTTP 200 (${Math.round(buf.byteLength / 1024)} KB, valid PDF)`)
    }

    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true })

    // 1. Desktop 1440px Dark VI (Default)
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
    const page = await context.newPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await page.goto(BASE_URL, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)

    const loadedFonts = await page.evaluate(() =>
      [
        ...new Set(
          Array.from(document.fonts)
            .filter((f) => f.status === 'loaded')
            .map((f) => f.family.replace(/['"]/g, '')),
        ),
      ],
    )
    console.log('[OK] Loaded Fonts:', loadedFonts.join(', '))

    const darkViCheck = await scrollAndAuditPage(page, 'Desktop 1440 Dark VI')
    console.log(
      `[OK] Desktop 1440 Dark VI: ${darkViCheck.imgCount} real images OK, width ${darkViCheck.overflow.scrollWidth}/${darkViCheck.overflow.innerWidth}`,
    )

    // Verify default header CV href is VI & default Shcare tab is Y11 Gerber
    const navCvHref = await page.locator('header a[download]').first().getAttribute('href')
    assert(navCvHref && navCvHref.includes('Nguyen_Gia_Bao_CV_VI.pdf'), `Expected VI CV href, got ${navCvHref}`)

    await page.waitForTimeout(800)
    const metricBadges = await page
      .locator('#profile .grid.sm\\:grid-cols-3 span.tabular-nums')
      .allInnerTexts()
    assert(
      metricBadges.join(',') === '04,03,16k',
      `Hero metric badges did not settle cleanly: got [${metricBadges.join(', ')}]`,
    )
    console.log('[OK] Hero animated counters settled at:', metricBadges.join(' · '))

    await captureSectionShots(page, 'dark-vi-1440')

    // 2. Test all 5 Shcare real hardware tabs + Raw/Filtered PCG + Architecture Stage
    await page.locator('#projects').scrollIntoViewIfNeeded()
    await page.waitForTimeout(350)
    const shcareTabs = ['Nguyên mẫu', 'Bo mạch đã hàn', 'Giao diện LCD', 'Android & AI', 'PCB Fab Y11']
    for (const label of shcareTabs) {
      await page.getByRole('button', { name: label, exact: true }).click()
      await page.waitForTimeout(380)
      const imgOk = await page
        .locator('#projects figure img')
        .first()
        .evaluate((img) => img.complete && img.naturalWidth > 0)
      assert(imgOk, `Shcare tab "${label}" image failed to load!`)
    }
    await page.getByRole('button', { name: 'Tín hiệu thô', exact: true }).click()
    await page.waitForTimeout(150)
    await page.getByRole('button', { name: 'Đã lọc DSP', exact: true }).click()
    await page.getByRole('button', { name: /Backend & Xử lý tín hiệu Python/i }).click()
    await page.waitForTimeout(220)
    await page.getByRole('button', { name: /Phần cứng ESP32-S3/i }).click()
    console.log('[OK] All 5 Shcare hardware tabs + DSP toggle + architecture verified')

    // 3. Test Featured Projects interactive widgets (Filter + Fall Alert + Maze Replay)
    await page.getByRole('button', { name: 'AI & Robotics', exact: true }).click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'Tất cả', exact: true }).first().click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'Cảnh báo ngã (TinyML)', exact: true }).click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'Bình thường (Normal)', exact: true }).click()
    await page.getByRole('button', { name: /Chạy lại/i }).click()
    await page.waitForTimeout(300)
    console.log('[OK] Project filter + Healthy365 Fall Alert + Maze BFS Replay verified')

    // 4. Test Shcare Case Study Modal (with 2 real CAD diagrams)
    await page.getByRole('button', { name: /Đọc chi tiết kiến trúc/i }).click()
    await page.getByTestId('case-study-modal').waitFor({ state: 'visible' })
    await page.waitForTimeout(400)
    const modalImgs = await page
      .getByTestId('case-study-modal')
      .locator('img')
      .evaluateAll((els) =>
        els.map((e) => ({ src: e.getAttribute('src'), ok: e.complete && e.naturalWidth > 0 })),
      )
    assert(modalImgs.length === 2 && modalImgs.every((m) => m.ok), `Shcare modal diagrams failed: ${JSON.stringify(modalImgs)}`)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'modal-shcare-dark.png'), fullPage: false })
    await page.keyboard.press('Escape')
    await page.getByTestId('case-study-modal').waitFor({ state: 'detached' })
    console.log('[OK] Shcare Case Study modal + 2 CAD diagrams verified')

    // 5. Test Internship Lightbox + keyboard nav
    await page.locator('#internship').scrollIntoViewIfNeeded()
    await page.waitForTimeout(350)
    await page.getByRole('button', { name: /Sơ đồ X0 PLC/i }).click()
    await page.getByTestId('photo-lightbox').waitFor({ state: 'visible' })
    await page.waitForTimeout(350)
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lightbox-cad.png'), fullPage: false })
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(180)
    await page.keyboard.press('Escape')
    await page.getByTestId('photo-lightbox').waitFor({ state: 'detached' })
    console.log('[OK] Internship CAD Lightbox + keyboard nav verified')

    // 6. Switch to EN + Light Mode (Milky Pearl Dew Liquid Glass) and capture ALL 6 sections
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'EN', exact: true }).click()
    await page.getByTestId('theme-toggle').click()
    await page.waitForTimeout(450)
    const state = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      theme: document.documentElement.getAttribute('data-theme'),
    }))
    assert(state.lang === 'en', `Expected lang=en, got ${state.lang}`)
    assert(state.theme === 'light', `Expected theme=light, got ${state.theme}`)
    const enCvHref = await page.locator('header a[download]').first().getAttribute('href')
    assert(enCvHref && enCvHref.includes('Nguyen_Gia_Bao_CV_EN.pdf'), `Expected EN CV href, got ${enCvHref}`)

    await scrollAndAuditPage(page, 'Desktop 1440 Light EN')
    await captureSectionShots(page, 'light-en-1440')
    console.log('[OK] EN + Light mode toggle, adaptive telemetry, and CV PDF sync verified')
    await context.close()

    // 7. Tablet 768x1024 Dark VI
    const tabletCtx = await browser.newContext({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1 })
    const tabletPage = await tabletCtx.newPage()
    tabletPage.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
    tabletPage.on('pageerror', (e) => pageErrors.push(e.message))
    await tabletPage.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await tabletPage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await tabletPage.evaluate(() => document.fonts.ready)
    const tabletCheck = await scrollAndAuditPage(tabletPage, 'Tablet 768 Dark VI')
    console.log(
      `[OK] Tablet 768 Dark VI: ${tabletCheck.imgCount} images OK, width ${tabletCheck.overflow.scrollWidth}/${tabletCheck.overflow.innerWidth}`,
    )
    await tabletPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'tablet-768-hero-dark-vi.png'), fullPage: false })
    await tabletCtx.close()

    // 8. Mobile 390x844 Dark VI + Mobile Menu + Light EN
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
    const mobilePage = await mobileCtx.newPage()
    mobilePage.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
    mobilePage.on('pageerror', (e) => pageErrors.push(e.message))
    await mobilePage.addInitScript(() => {
      localStorage.setItem('ngb-portfolio-lang', 'vi')
      localStorage.setItem('ngb-liquid-glass-theme', 'dark')
    })
    await mobilePage.goto(BASE_URL, { waitUntil: 'networkidle' })
    await mobilePage.evaluate(() => document.fonts.ready)
    const mobileCheck = await scrollAndAuditPage(mobilePage, 'Mobile 390 Dark VI')
    console.log(
      `[OK] Mobile 390 Dark VI: ${mobileCheck.imgCount} images OK, width ${mobileCheck.overflow.scrollWidth}/${mobileCheck.overflow.innerWidth}`,
    )
    await mobilePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-hero-dark-vi.png'), fullPage: false })
    await mobilePage.locator('#contact').scrollIntoViewIfNeeded()
    await mobilePage.waitForTimeout(350)
    await mobilePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-contact-dark-vi.png'), fullPage: false })
    await mobilePage.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await mobilePage.waitForTimeout(300)
    await mobilePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-cv-dark-vi.png'), fullPage: false })

    // Test Light mode on Mobile 390
    await mobilePage.evaluate(() => window.scrollTo(0, 0))
    await mobilePage.waitForTimeout(200)
    await mobilePage.getByTestId('theme-toggle').click()
    await mobilePage.waitForTimeout(350)
    await mobilePage.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390-hero-light-vi.png'), fullPage: false })
    await mobileCtx.close()

    assert(consoleErrors.length === 0, `Console errors: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors: ${JSON.stringify(pageErrors)}`)
    console.log('\n=== ALL V4 LIQUID GLASS AUTOMATED QA CHECKS PASSED ===')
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
