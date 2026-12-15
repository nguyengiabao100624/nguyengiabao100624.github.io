import { chromium } from 'playwright-core'
import { execSync, spawn } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'

const OUT_DIR =
  'C:/Users/baobe/.gemini/antigravity/brain/d0813759-615c-4f66-82af-24f0bc9d275d/qa_screenshots_v61'
fs.mkdirSync(OUT_DIR, { recursive: true })

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 4197
const URL = `http://127.0.0.1:${PORT}/`

async function waitForServer(url, timeoutMs = 15000) {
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
  throw new Error('Preview server timeout')
}

async function startPreview() {
  const proc = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT)], {
    cwd: process.cwd(),
    shell: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  proc.unref()
  await waitForServer(URL)
  return proc
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const server = await startPreview()
  let browser
  try {
    browser = await chromium.launch({ headless: true, executablePath: CHROME_PATH })
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(String(e)))

    await page.goto(URL, { waitUntil: 'networkidle' })
    await sleep(350)

    const readNavThumb = () =>
      page.evaluate(() => {
        const el = document.querySelector('[data-droplet-thumb="navbar-droplet"]')
        const core = el?.querySelector('.liquid-droplet-glow-core')
        const rect = el.getBoundingClientRect()
        const cs = getComputedStyle(el)
        return {
          left: Number(rect.left.toFixed(2)),
          width: Number(rect.width.toFixed(2)),
          glowVar: Number(el.style.getPropertyValue('--droplet-glow') || '0'),
          glowingAttr: el.getAttribute('data-droplet-glowing'),
          coreOpacity: Number(getComputedStyle(core).opacity),
          boxShadow: cs.boxShadow,
          transform: el.style.transform,
        }
      })

    // 1. Verify ZERO hover follow on Header links
    const initial = await readNavThumb()
    await page.hover('[data-droplet-item="projects"]')
    await sleep(120)
    const afterHover1 = await readNavThumb()
    await page.hover('[data-droplet-item="internship"]')
    await sleep(120)
    const afterHover2 = await readNavThumb()
    await page.hover('[data-droplet-item="contact"]')
    await sleep(120)
    const afterHover3 = await readNavThumb()

    if (
      Math.abs(afterHover1.left - initial.left) > 0.5 ||
      Math.abs(afterHover2.left - initial.left) > 0.5 ||
      Math.abs(afterHover3.left - initial.left) > 0.5
    ) {
      throw new Error(
        `Header droplet moved on hover! initial=${initial.left}, h1=${afterHover1.left}, h2=${afterHover2.left}, h3=${afterHover3.left}`,
      )
    }

    // 2. Verify Dark Mode Click Glow + Viscous Glide
    const contactBox = await page.locator('[data-droplet-item="contact"]').boundingBox()
    await page.mouse.click(contactBox.x + contactBox.width / 2, contactBox.y + contactBox.height / 2)
    await sleep(80)
    const darkMid = await readNavThumb()
    await page.screenshot({ path: path.join(OUT_DIR, 'v61-dark-glow-midflight.png') })
    await sleep(1250)
    const darkSettled = await readNavThumb()

    if (darkMid.glowVar < 0.65 || darkMid.coreOpacity < 0.65 || darkMid.glowingAttr !== 'true') {
      throw new Error(`Dark click glow did not illuminate: ${JSON.stringify(darkMid)}`)
    }
    if (darkMid.left <= initial.left + 20 || darkMid.left >= darkSettled.left - 10) {
      throw new Error(
        `Dark droplet did not glide mid-flight: init=${initial.left}, mid=${darkMid.left}, end=${darkSettled.left}`,
      )
    }
    if (darkSettled.glowVar > 0.02 || darkSettled.glowingAttr !== 'false') {
      throw new Error(`Dark glow did not decay cleanly after landing: ${JSON.stringify(darkSettled)}`)
    }

    // 3. Verify Re-Clicking Active Tab still emits Water-Droplet Glow Pulse
    await page.mouse.click(contactBox.x + contactBox.width / 2, contactBox.y + contactBox.height / 2)
    await sleep(45)
    const inPlaceGlow = await readNavThumb()
    if (inPlaceGlow.glowVar < 0.7 || inPlaceGlow.glowingAttr !== 'true') {
      throw new Error(`In-place click glow failed: ${JSON.stringify(inPlaceGlow)}`)
    }
    await sleep(700)

    // Capture non-scrolling glowing droplet mid-flight in Dark Mode (Skills Filter: first -> last pill)
    await page.evaluate(() => document.getElementById('skills')?.scrollIntoView({ behavior: 'instant' }))
    await sleep(300)
    const aiSkillBtn = page.locator('#skills [data-droplet-item]').last()
    const aiBox = await aiSkillBtn.boundingBox()
    await page.mouse.click(aiBox.x + aiBox.width / 2, aiBox.y + aiBox.height / 2)
    await sleep(75)
    await page.screenshot({ path: path.join(OUT_DIR, 'v61-dark-skills-glow-midflight.png') })
    await sleep(600)

    // 4. Switch to Light Mode VI & Return to Top Hero
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await sleep(350)
    const profileBox = await page.locator('[data-droplet-item="profile"]').boundingBox()
    await page.mouse.click(profileBox.x + profileBox.width / 2, profileBox.y + profileBox.height / 2)
    await sleep(800)
    await page.click('[data-testid="theme-toggle"]')
    await sleep(450)

    const lightBackdropFilter = await page.evaluate(() => {
      const h = document.querySelector('.liquid-header')
      const c = document.querySelector('.liquid-glass')
      return {
        headerBackdrop: getComputedStyle(h).backdropFilter,
        headerBg: getComputedStyle(h).backgroundImage,
        cardBackdrop: getComputedStyle(c).backdropFilter,
      }
    })
    if (!lightBackdropFilter.headerBackdrop || lightBackdropFilter.headerBackdrop === 'none') {
      throw new Error(`Light Mode backdrop-filter is NONE! ${JSON.stringify(lightBackdropFilter)}`)
    }

    await page.screenshot({ path: path.join(OUT_DIR, 'v61-light-vi-hero.png') })

    // Scroll 230px down so sticky header sits directly over the Hero text + portrait to prove real glass blur refraction
    await page.evaluate(() => window.scrollTo({ top: 230, behavior: 'instant' }))
    await sleep(250)
    await page.screenshot({ path: path.join(OUT_DIR, 'v61-light-vi-header-refraction.png') })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await sleep(200)

    // Capture Light Mode glowing droplet mid-flight on Header (`Giới thiệu` -> `Dự án`)
    const projBox = await page.locator('[data-droplet-item="projects"]').boundingBox()
    await page.mouse.click(projBox.x + projBox.width / 2, projBox.y + projBox.height / 2)
    await sleep(75)
    const lightMid = await readNavThumb()
    await page.screenshot({ path: path.join(OUT_DIR, 'v61-light-vi-glow-midflight.png') })
    await sleep(980)
    await page.evaluate(() => document.getElementById('skills')?.scrollIntoView({ behavior: 'instant' }))
    await sleep(350)
    await page.screenshot({ path: path.join(OUT_DIR, 'v61-light-vi-skills.png') })

    if (lightMid.glowVar < 0.65 || lightMid.coreOpacity < 0.65) {
      throw new Error(`Light click glow did not illuminate: ${JSON.stringify(lightMid)}`)
    }
    if (errors.length > 0) {
      throw new Error(`Console/Page errors: ${errors.join('; ')}`)
    }

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          hoverIsolation: {
            initialLeft: initial.left,
            afterHoverShcare: afterHover1.left,
            afterHoverSkills: afterHover2.left,
            afterHoverContact: afterHover3.left,
          },
          darkClickGlow: {
            midLeft: darkMid.left,
            midGlow: darkMid.glowVar,
            midCoreOpacity: darkMid.coreOpacity,
            settledLeft: darkSettled.left,
            settledGlow: darkSettled.glowVar,
          },
          inPlaceClickGlow: {
            glowVar: inPlaceGlow.glowVar,
            transform: inPlaceGlow.transform,
          },
          lightClickGlow: {
            midLeft: lightMid.left,
            midGlow: lightMid.glowVar,
            midCoreOpacity: lightMid.coreOpacity,
          },
          consoleErrors: errors.length,
        },
        null,
        2,
      ),
    )
  } finally {
    if (browser) await browser.close()
    try {
      execSync(`taskkill /PID ${server.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      // ignore
    }
  }
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
