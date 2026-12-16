import { execSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const PROJECT_ROOT = path.resolve('d:/Study/CV/portfolio-web')
const SCREENSHOT_DIR = path.resolve(
  'C:/Users/baobe/.gemini/antigravity/brain/e144490a-9a1b-463e-9652-12a68ce6176c/v92',
)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4227
const BASE_URL = `http://127.0.0.1:${PORT}`

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })

function assert(condition, message) {
  if (!condition) {
    throw new Error(`V9.2 QA GATE FAILED: ${message}`)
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

async function auditViewportLanguage(page, vpLabel, expectedLang) {
  const res = await page.evaluate(() => {
    const bodyText = document.body.innerText || ''
    const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') || ''
    const ariaText = Array.from(document.querySelectorAll('[aria-label]'))
      .map((el) => el.getAttribute('aria-label') || '')
      .join(' | ')
    const combined = `${bodyText}\n${metaDesc}\n${ariaText}`
    const forbiddenMatches =
      combined.match(/sinh viên năm cuối|final-year student|final-year/gi) || []
    const harvardCount = (bodyText.match(/harvard/gi) || []).length
    const gpaCount = (bodyText.match(/\bgpa\b/gi) || []).length
    const emojiCount = (bodyText.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length

    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      overflowPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      metaDesc,
      forbiddenCount: forbiddenMatches.length,
      forbiddenMatches,
      harvardCount,
      gpaCount,
      emojiCount,
      hasViRole: bodyText.includes('Kỹ sư Hệ thống Nhúng, Firmware & AIoT'),
      hasEnRole: bodyText.includes('Embedded Systems, Firmware & AIoT Engineer'),
      hasViIntro: bodyText.includes('Phát triển trọn luồng hệ thống phần cứng kết nối'),
      hasEnIntro: bodyText.includes('Engineering dependable end-to-end connected hardware'),
    }
  })

  assert(
    res.forbiddenCount === 0,
    `${vpLabel} (${expectedLang}): Found forbidden student-first text: ${JSON.stringify(res.forbiddenMatches)}`,
  )
  assert(
    res.metaDesc.includes('Kỹ sư Hệ thống Nhúng, Firmware & AIoT'),
    `${vpLabel}: <meta name="description"> missing updated positioning: "${res.metaDesc}"`,
  )
  assert(
    res.overflowPx <= 0,
    `${vpLabel} (${expectedLang}): Horizontal overflow (${res.scrollWidth} > ${res.clientWidth})`,
  )
  assert(
    res.harvardCount === 0 && res.gpaCount === 0 && res.emojiCount === 0,
    `${vpLabel} (${expectedLang}): Content hygiene regression: ${JSON.stringify(res)}`,
  )
  if (expectedLang === 'vi') {
    assert(
      res.hasViRole && res.hasViIntro,
      `${vpLabel} (vi): Missing VI engineering roleSubtitle or shortIntro! ${JSON.stringify(res)}`,
    )
  } else {
    assert(
      res.hasEnRole && res.hasEnIntro,
      `${vpLabel} (en): Missing EN engineering roleSubtitle or shortIntro! ${JSON.stringify(res)}`,
    )
  }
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
    viewports: {},
    screenshots: {},
  }

  let browser
  try {
    await waitForServer(BASE_URL)
    console.log(`[OK] Vite preview server ready at ${BASE_URL}`)

    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true })

    const viewports = [
      { key: '1680x940', width: 1680, height: 940, dpr: 2, isMobile: false },
      { key: '1440x900', width: 1440, height: 900, dpr: 2, isMobile: false },
      { key: '390x844', width: 390, height: 844, dpr: 3, isMobile: true },
      { key: '360x800', width: 360, height: 800, dpr: 3, isMobile: true },
    ]

    for (const vp of viewports) {
      const ctx = await browser.newContext({
        reducedMotion: 'reduce',
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.dpr,
        isMobile: vp.isMobile,
        hasTouch: vp.isMobile,
      })
      const page = await ctx.newPage()
      page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`[${vp.key}] ${m.text()}`))
      page.on('pageerror', (e) => pageErrors.push(`[${vp.key}] ${e.message}`))

      await page.addInitScript(() => {
        localStorage.setItem('ngb-portfolio-lang', 'vi')
        localStorage.setItem('ngb-liquid-glass-theme', 'dark')
      })

      await page.goto(BASE_URL, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(550)

      // Audit Dark VI
      const viAudit = await auditViewportLanguage(page, vp.key, 'vi')

      if (vp.key === '1440x900') {
        report.screenshots.heroDarkVi1440 = path.join(SCREENSHOT_DIR, 'v92-hero-dark-vi-1440.png')
        await page.screenshot({ path: report.screenshots.heroDarkVi1440, fullPage: false })
      }
      if (vp.key === '360x800') {
        report.screenshots.heroDarkVi360 = path.join(SCREENSHOT_DIR, 'v92-hero-dark-vi-360.png')
        await page.screenshot({ path: report.screenshots.heroDarkVi360, fullPage: false })
      }

      // Switch to EN + Light Mode
      await page.locator('#language-pill [data-droplet-item="en"]').click()
      await page.waitForTimeout(420)
      await page.getByTestId('theme-toggle').click()
      await page.waitForTimeout(580)

      const enAudit = await auditViewportLanguage(page, vp.key, 'en')

      if (vp.key === '1440x900') {
        report.screenshots.heroLightEn1440 = path.join(SCREENSHOT_DIR, 'v92-hero-light-en-1440.png')
        await page.screenshot({ path: report.screenshots.heroLightEn1440, fullPage: false })
      }

      report.viewports[vp.key] = { vi: viAudit, en: enAudit }
      console.log(`[OK] ${vp.key} VI + EN engineering positioning & 0px overflow verified`)
      await ctx.close()
    }

    assert(consoleErrors.length === 0, `Console errors: ${JSON.stringify(consoleErrors)}`)
    assert(pageErrors.length === 0, `Page errors: ${JSON.stringify(pageErrors)}`)

    const reportPath = path.join(SCREENSHOT_DIR, 'qa_v92_report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8')
    console.log('\n=== ALL SPRINT V9.2 HERO ENGINEERING POSITIONING QA GATES PASSED ===')
    console.log(`Report saved to: ${reportPath}`)
  } finally {
    if (browser) await browser.close()
    if (srv.pid) {
      try {
        execSync(`taskkill /PID ${srv.pid} /T /F`, { stdio: 'ignore' })
      } catch {
        // ignore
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
