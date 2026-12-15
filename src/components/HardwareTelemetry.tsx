import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { Lang } from '@/data/portfolioData'
import LiquidGlassCard from './LiquidGlassCard'
import { Beacon, Segments } from './StudioControls'

function readCssToken(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function isMotionDisabled(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-motion') === 'off'
  )
}

function circularCycleDistance(a: number, b: number): number {
  const diff = Math.abs(a - b)
  return Math.min(diff, 1 - diff)
}

/* ==========================================================================
   1. Shcare Live 60fps Heart-Sound PCG Oscilloscope (Zero-Reflow Mobile & Desktop)
   ========================================================================== */
function samplePcg(t: number, noiseAmount: number): number {
  const cycle = ((t % 1) + 1) % 1
  const s1Env = Math.exp(-Math.pow((cycle - 0.18) / 0.042, 2))
  const s1 = s1Env * Math.sin((cycle - 0.18) * 145) * 0.88
  const s2Env = Math.exp(-Math.pow((cycle - 0.46) / 0.032, 2))
  const s2 = s2Env * Math.sin((cycle - 0.46) * 185) * 0.54
  const rawNoise =
    (Math.sin(t * 97.3) * 0.16 +
      Math.sin(t * 213.7 + 1.1) * 0.12 +
      Math.cos(t * 41.2) * 0.09) *
    noiseAmount
  return s1 + s2 + rawNoise
}

export function ShcarePcgMonitor({ lang }: { lang: Lang }) {
  const [mode, setMode] = useState<'filtered' | 'raw'>('filtered')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const s1PillRef = useRef<HTMLSpanElement | null>(null)
  const s2PillRef = useRef<HTMLSpanElement | null>(null)
  const s1DotRef = useRef<HTMLSpanElement | null>(null)
  const s2DotRef = useRef<HTMLSpanElement | null>(null)
  const targetNoiseRef = useRef(0)
  const currentNoiseRef = useRef(0)
  const phaseRef = useRef(0)

  useEffect(() => {
    targetNoiseRef.current = mode === 'raw' ? 1 : 0
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let isVisible = true
    let lastTime = performance.now()
    let cachedW = 360
    let cachedH = 112
    let cachedDpr = 1.5
    let sampleStep = 1.5
    let gridColor = 'rgba(148, 163, 184, 0.10)'
    let waveStroke = '#60a5fa'
    let waveGlow = 'rgba(96, 165, 250, 0.42)'
    let waveRaw = '#94a3b8'

    const syncCanvasMetrics = () => {
      cachedW = canvas.clientWidth || 360
      cachedH = canvas.clientHeight || 112
      const isMobileScreen = cachedW < 420 || window.innerWidth < 768
      cachedDpr = Math.min(window.devicePixelRatio || 1, isMobileScreen ? 1.5 : 2)
      sampleStep = isMobileScreen ? 2 : 1.5
      const pw = Math.round(cachedW * cachedDpr)
      const ph = Math.round(cachedH * cachedDpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
    }

    const syncThemeColors = () => {
      gridColor = readCssToken('--wave-grid', 'rgba(148, 163, 184, 0.10)')
      waveStroke = readCssToken('--wave-stroke', '#60a5fa')
      waveGlow = readCssToken('--wave-glow', 'rgba(96, 165, 250, 0.42)')
      waveRaw = readCssToken('--wave-raw', '#94a3b8')
    }

    syncCanvasMetrics()
    syncThemeColors()

    const applyBeatIndicators = (s1Level: number, s2Level: number) => {
      if (s1PillRef.current && s1DotRef.current) {
        s1PillRef.current.style.transform = `scale(${(1 + s1Level * 0.075).toFixed(3)})`
        s1DotRef.current.style.opacity = (0.35 + s1Level * 0.65).toFixed(3)
        s1DotRef.current.style.transform = `scale(${(0.88 + s1Level * 0.42).toFixed(3)})`
      }
      if (s2PillRef.current && s2DotRef.current) {
        s2PillRef.current.style.transform = `scale(${(1 + s2Level * 0.075).toFixed(3)})`
        s2DotRef.current.style.opacity = (0.35 + s2Level * 0.65).toFixed(3)
        s2DotRef.current.style.transform = `scale(${(0.88 + s2Level * 0.42).toFixed(3)})`
      }
    }

    const renderFrame = (now: number, advance: boolean) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
      lastTime = now

      if (advance) {
        currentNoiseRef.current +=
          (targetNoiseRef.current - currentNoiseRef.current) * Math.min(1, dt * 8.5)
        phaseRef.current += dt * 0.72
      } else {
        currentNoiseRef.current = targetNoiseRef.current
      }

      const phase = phaseRef.current
      const noise = currentNoiseRef.current
      const dpr = cachedDpr
      const width = cachedW
      const height = cachedH
      const step = sampleStep

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      // Precision Oscilloscope Grid
      ctx.strokeStyle = gridColor
      ctx.lineWidth = 1
      const midY = height * 0.5
      ctx.beginPath()
      for (let gy = height / 4; gy < height; gy += height / 4) {
        ctx.moveTo(0, gy)
        ctx.lineTo(width, gy)
      }
      for (let gx = width / 8; gx < width; gx += width / 8) {
        ctx.moveTo(gx, 0)
        ctx.lineTo(gx, height)
      }
      ctx.stroke()

      const isMostlyFiltered = noise < 0.48
      const strokeColor = isMostlyFiltered ? waveStroke : waveRaw
      const glowColor = isMostlyFiltered ? waveGlow : 'rgba(148, 163, 184, 0.24)'
      const cyclesVisible = 2.45
      const amp = height * 0.39
      const scanMaxX = Math.max(24, width - 8)
      const headT = cyclesVisible + phase
      const headY = midY - samplePcg(headT, noise) * amp

      // Subtle Raw Under-Trace Ghost during DSP crossfade for visual depth
      if (noise > 0.03 && noise < 0.97) {
        ctx.save()
        ctx.globalAlpha = 0.25 * (1 - Math.abs(noise - 0.5) * 1.4)
        ctx.beginPath()
        for (let x = 0; x <= scanMaxX; x += 2.5) {
          const t = (x / scanMaxX) * cyclesVisible + phase
          const y = midY - samplePcg(t, 1) * amp
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = waveRaw
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.restore()
      }

      // Main Waveform Path + Soft Outer Glow
      ctx.beginPath()
      let lastX = 0
      for (let x = 0; x <= scanMaxX; x += step) {
        const t = (x / scanMaxX) * cyclesVisible + phase
        const y = midY - samplePcg(t, noise) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        lastX = x
      }
      if (lastX < scanMaxX) {
        ctx.lineTo(scanMaxX, headY)
      }
      ctx.strokeStyle = glowColor
      ctx.lineWidth = 5.2
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.strokeStyle = strokeColor
      ctx.lineWidth = 2.0
      ctx.stroke()

      // Soft Luminous Comet Trail Leading Into Trace Head Orb
      const trailStart = Math.max(0, scanMaxX - 50)
      const trailGrad = ctx.createLinearGradient(trailStart, 0, scanMaxX, 0)
      trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)')
      trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0.68)')
      ctx.beginPath()
      let lastTrailX = trailStart
      for (let x = trailStart; x <= scanMaxX; x += step) {
        const t = (x / scanMaxX) * cyclesVisible + phase
        const y = midY - samplePcg(t, noise) * amp
        if (x === trailStart) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        lastTrailX = x
      }
      if (lastTrailX < scanMaxX) {
        ctx.lineTo(scanMaxX, headY)
      }
      ctx.strokeStyle = trailGrad
      ctx.lineWidth = 2.3
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.stroke()

      // Glowing Trace Head Orb
      ctx.save()
      ctx.globalAlpha = 0.28
      ctx.beginPath()
      ctx.arc(scanMaxX, headY, 7.4, 0, Math.PI * 2)
      ctx.fillStyle = strokeColor
      ctx.fill()
      ctx.restore()

      ctx.beginPath()
      ctx.arc(scanMaxX, headY, 3.3, 0, Math.PI * 2)
      ctx.fillStyle = strokeColor
      ctx.fill()

      ctx.beginPath()
      ctx.arc(scanMaxX, headY, 1.3, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()

      ctx.restore()

      // Live S1 / S2 Beat Envelope Pulse at Scan Head
      const headCycle = ((headT % 1) + 1) % 1
      const s1Pulse = advance
        ? Math.exp(-Math.pow(circularCycleDistance(headCycle, 0.18) / 0.06, 2))
        : 0.25
      const s2Pulse = advance
        ? Math.exp(-Math.pow(circularCycleDistance(headCycle, 0.46) / 0.05, 2))
        : 0.25
      applyBeatIndicators(s1Pulse, s2Pulse)
    }

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const tick = (now: number) => {
      rafId = 0
      if (!isVisible) return
      if (isMotionDisabled()) {
        renderFrame(now, false)
        return
      }
      renderFrame(now, true)
      rafId = window.requestAnimationFrame(tick)
    }

    const startLoopIfEligible = () => {
      if (isMotionDisabled()) {
        stopLoop()
        renderFrame(performance.now(), false)
        return
      }
      if (isVisible && !rafId) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    renderFrame(performance.now(), false)
    startLoopIfEligible()

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        isVisible = entry.isIntersecting
        if (isVisible) startLoopIfEligible()
        else stopLoop()
      },
      { threshold: 0.05 },
    )
    io.observe(container)

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasMetrics()
            if (!rafId) renderFrame(performance.now(), false)
          })
        : null
    ro?.observe(canvas)

    const mo = new MutationObserver(() => {
      syncThemeColors()
      if (isMotionDisabled()) {
        stopLoop()
        renderFrame(performance.now(), false)
      } else if (isVisible) {
        renderFrame(performance.now(), false)
        startLoopIfEligible()
      }
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-motion'],
    })

    return () => {
      ro?.disconnect()
      io.disconnect()
      mo.disconnect()
      stopLoop()
    }
  }, [])

  return (
    <div ref={containerRef} className="min-w-0">
      <LiquidGlassCard className="rounded-[24px] p-3.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Beacon pulse />
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums sm:text-xs">
              PCG · 16 kHz I2S
            </span>
          </div>

          <div className="min-w-0 max-w-full">
            <Segments
              id="shcare-pcg-pill"
              label={lang === 'vi' ? 'Chế độ tín hiệu PCG' : 'PCG signal mode'}
              items={[
                { id: 'raw', label: lang === 'vi' ? 'Tín hiệu thô' : 'Raw' },
                { id: 'filtered', label: lang === 'vi' ? 'Đã lọc DSP' : 'Filtered (DSP)' },
              ]}
              value={mode}
              onChange={setMode}
              compact
            />
          </div>
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] px-2 py-2 sm:mt-3.5">
          <canvas
            ref={canvasRef}
            className="block h-[108px] w-full sm:h-[112px]"
            role="img"
            aria-label={
              mode === 'filtered'
                ? lang === 'vi'
                  ? 'Minh họa PCG 16 kHz đã lọc DSP với đỉnh âm S1 và S2'
                  : 'Illustrative 16 kHz DSP-filtered PCG waveform highlighting S1 and S2'
                : lang === 'vi'
                  ? 'Minh họa tín hiệu PCG thô 16 kHz trước khi lọc nhiễu'
                  : 'Illustrative 16 kHz raw I2S PCG signal before bandpass denoising'
            }
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span
              ref={s1PillRef}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--accent-text)] tabular-nums will-change-transform"
            >
              <span
                ref={s1DotRef}
                aria-hidden="true"
                className="size-1.5 rounded-full bg-[var(--accent-primary)]"
              />
              S1
            </span>
            <span
              ref={s2PillRef}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--telemetry-emerald-border)] bg-[var(--telemetry-emerald-soft)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--telemetry-emerald)] tabular-nums will-change-transform"
            >
              <span
                ref={s2DotRef}
                aria-hidden="true"
                className="size-1.5 rounded-full bg-[var(--telemetry-emerald)]"
              />
              S2
            </span>
            <span className="ml-0.5 text-[11.5px] sm:ml-1 sm:text-xs">
              {lang === 'vi' ? 'Dạng sóng minh họa lọc DSP' : 'Illustrative DSP waveform'}
            </span>
          </div>
          <span className="font-mono text-[11.5px] font-semibold tabular-nums text-[var(--accent-text)] sm:text-xs">
            {mode === 'filtered' ? 'Bandpass ON' : 'RAW I2S'}
          </span>
        </div>
      </LiquidGlassCard>
    </div>
  )
}

/* ==========================================================================
   2. Healthy365 Micro-Monitor (Zero-Reflow PPG Trace + 4 Truthful Sensors + TinyML Fall Toggle)
   ========================================================================== */
function samplePpg(t: number, fallAlert: boolean): number {
  const cycle = ((t % 1) + 1) % 1
  if (fallAlert) {
    const impact = Math.exp(-Math.pow((cycle - 0.42) / 0.09, 2)) * Math.sin(cycle * 95) * 0.95
    const jitter = Math.sin(t * 48) * 0.14
    return impact + jitter
  }
  const systolic = Math.exp(-Math.pow((cycle - 0.24) / 0.055, 2)) * 0.88
  const diastolic = Math.exp(-Math.pow((cycle - 0.43) / 0.08, 2)) * 0.34
  return systolic + diastolic - 0.22
}

export function Healthy365MicroMonitor({ lang }: { lang: Lang }) {
  const [fallAlert, setFallAlert] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fallAlertRef = useRef(false)
  const phaseRef = useRef(0)

  useEffect(() => {
    fallAlertRef.current = fallAlert
  }, [fallAlert])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let isVisible = true
    let lastTime = performance.now()
    let cachedW = 260
    let cachedH = 108
    let cachedDpr = 1.5
    let sampleStep = 1.5
    let gridColor = 'rgba(148, 163, 184, 0.10)'
    let strokeNormal = '#60a5fa'
    let glowNormal = 'rgba(96, 165, 250, 0.36)'
    let strokeAlert = '#f59e0b'
    let glowAlert = 'rgba(245, 158, 11, 0.36)'

    const syncCanvasMetrics = () => {
      cachedW = canvas.clientWidth || 260
      cachedH = canvas.clientHeight || 108
      const isMobileScreen = cachedW < 420 || window.innerWidth < 768
      cachedDpr = Math.min(window.devicePixelRatio || 1, isMobileScreen ? 1.5 : 2)
      sampleStep = isMobileScreen ? 2 : 1.5
      const pw = Math.round(cachedW * cachedDpr)
      const ph = Math.round(cachedH * cachedDpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
    }

    const syncThemeColors = () => {
      gridColor = readCssToken('--wave-grid', 'rgba(148, 163, 184, 0.10)')
      strokeNormal = readCssToken('--wave-stroke', '#60a5fa')
      glowNormal = readCssToken('--wave-glow', 'rgba(96, 165, 250, 0.36)')
      strokeAlert = readCssToken('--wave-alert', '#f59e0b')
      glowAlert = readCssToken('--wave-alert-glow', 'rgba(245, 158, 11, 0.36)')
    }

    syncCanvasMetrics()
    syncThemeColors()

    const renderFrame = (now: number, advance: boolean) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
      lastTime = now
      if (advance) {
        phaseRef.current += dt * 0.85
      }

      const phase = phaseRef.current
      const isAlert = fallAlertRef.current
      const dpr = cachedDpr
      const width = cachedW
      const height = cachedH
      const step = sampleStep
      const color = isAlert ? strokeAlert : strokeNormal
      const glow = isAlert ? glowAlert : glowNormal

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      // Adaptive Precision Grid
      ctx.strokeStyle = gridColor
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let gy = height / 4; gy < height; gy += height / 4) {
        ctx.moveTo(0, gy)
        ctx.lineTo(width, gy)
      }
      for (let gx = width / 6; gx < width; gx += width / 6) {
        ctx.moveTo(gx, 0)
        ctx.lineTo(gx, height)
      }
      ctx.stroke()

      const midY = height * 0.56
      const cycles = 3.1
      const amp = height * 0.39
      const scanMaxX = Math.max(20, width - 7)
      const headY = midY - samplePpg(cycles + phase, isAlert) * amp

      ctx.beginPath()
      let lastX = 0
      for (let x = 0; x <= scanMaxX; x += step) {
        const y = midY - samplePpg((x / scanMaxX) * cycles + phase, isAlert) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        lastX = x
      }
      if (lastX < scanMaxX) {
        ctx.lineTo(scanMaxX, headY)
      }
      ctx.strokeStyle = glow
      ctx.lineWidth = 4.8
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.strokeStyle = color
      ctx.lineWidth = 1.95
      ctx.stroke()

      // Live Trace Head Orb
      ctx.save()
      ctx.globalAlpha = 0.28
      ctx.beginPath()
      ctx.arc(scanMaxX, headY, 6.4, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.restore()

      ctx.beginPath()
      ctx.arc(scanMaxX, headY, 2.9, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()

      ctx.beginPath()
      ctx.arc(scanMaxX, headY, 1.15, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()

      ctx.restore()
    }

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const tick = (now: number) => {
      rafId = 0
      if (!isVisible) return
      if (isMotionDisabled()) {
        renderFrame(now, false)
        return
      }
      renderFrame(now, true)
      rafId = window.requestAnimationFrame(tick)
    }

    const startLoopIfEligible = () => {
      if (isMotionDisabled()) {
        stopLoop()
        renderFrame(performance.now(), false)
        return
      }
      if (isVisible && !rafId) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    renderFrame(performance.now(), false)
    startLoopIfEligible()

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        isVisible = entry.isIntersecting
        if (isVisible) startLoopIfEligible()
        else stopLoop()
      },
      { threshold: 0.05 },
    )
    io.observe(container)

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasMetrics()
            if (!rafId) renderFrame(performance.now(), false)
          })
        : null
    ro?.observe(canvas)

    const mo = new MutationObserver(() => {
      syncThemeColors()
      if (isMotionDisabled()) {
        stopLoop()
        renderFrame(performance.now(), false)
      } else if (isVisible) {
        renderFrame(performance.now(), false)
        startLoopIfEligible()
      }
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-motion'],
    })

    return () => {
      ro?.disconnect()
      io.disconnect()
      mo.disconnect()
      stopLoop()
    }
  }, [fallAlert])

  const sensors = [
    { name: 'MAX30102', note: 'HR / SpO2' },
    { name: 'MLX90614', note: lang === 'vi' ? 'Nhiệt độ cơ thể' : 'Body Temp' },
    { name: 'GPS', note: lang === 'vi' ? 'Định vị thời gian thực' : 'Realtime GPS' },
    {
      name: 'MPU6050',
      note: fallAlert
        ? lang === 'vi'
          ? 'Cảnh báo ngã!'
          : 'Fall Alert!'
        : lang === 'vi'
          ? 'TinyML phát hiện ngã'
          : 'TinyML Fall Detect',
    },
  ]

  return (
    <div ref={containerRef} className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex size-2 shrink-0 rounded-full ${
              fallAlert
                ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.75)]'
                : 'bg-[var(--telemetry-emerald)] shadow-[0_0_10px_var(--telemetry-emerald)]'
            }`}
          />
          <span
            aria-live="polite"
            className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums sm:text-xs"
          >
            {fallAlert
              ? lang === 'vi'
                ? 'TINYML · PHÁT HIỆN TÉ NGÃ'
                : 'TINYML · FALL DETECTED'
              : 'ESP32 · FREERTOS QUEUE'}
          </span>
        </div>

        <button
          type="button"
          aria-pressed={fallAlert}
          onClick={() => setFallAlert((prev) => !prev)}
          className={`min-h-8 shrink-0 rounded-full border px-3 py-1 text-[11.5px] font-semibold transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95] sm:px-3.5 sm:text-xs ${
            fallAlert
              ? 'border-amber-500/60 bg-amber-500/18 text-amber-800 shadow-[0_4px_14px_-3px_rgba(245,158,11,0.35)] dark:text-amber-200'
              : 'btn-liquid-glass text-[var(--ink-primary)]'
          }`}
        >
          {fallAlert
            ? lang === 'vi'
              ? 'Bình thường (Normal)'
              : 'Normal'
            : lang === 'vi'
              ? 'Cảnh báo ngã (TinyML)'
              : 'Fall Alert (TinyML)'}
        </button>
      </div>

      <div className="mt-3 grid items-stretch gap-2.5 sm:mt-3.5 sm:grid-cols-[1.15fr_1fr] sm:gap-3">
        <div className="flex items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] px-2 py-2">
          <canvas ref={canvasRef} className="block h-[102px] w-full sm:h-[108px]" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {sensors.map((sensor) => {
            const isAlertSensor = fallAlert && sensor.name === 'MPU6050'
            return (
              <div
                key={sensor.name}
                className={`flex min-w-0 flex-col justify-center rounded-xl border px-2.5 py-2 font-mono transition duration-250 ${
                  isAlertSensor
                    ? 'animate-pulse border-amber-500/75 bg-amber-500/20 text-amber-800 shadow-[0_0_20px_-4px_rgba(245,158,11,0.55)] dark:text-amber-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                }`}
              >
                <p className="text-[11.5px] leading-tight font-semibold sm:text-xs">{sensor.name}</p>
                <p
                  className={`mt-0.5 text-[10.5px] leading-snug sm:text-[11px] ${
                    isAlertSensor
                      ? 'text-amber-800/90 dark:text-amber-200/90'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {sensor.note}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ==========================================================================
   3. AI Maze Solver 5x5 Continuous 60fps Multi-Phase Simulation
      Phase 1 (0.00s - 0.85s): BFS Frontier Wave
      Phase 2 (0.85s - 2.75s): Smooth Lerp Robot Glide + Progressive Path
      Phase 3 (2.75s - 3.65s): Emerald Goal Completion Ring + Auto Next-Gen Maze
   ========================================================================== */
type Cell = [number, number]
type WallSegment = readonly [number, number, number, number]

interface BfsCell {
  col: number
  row: number
  dist: number
}

interface MazeLayout {
  walls: WallSegment[]
  path: Cell[]
  bfsCells: BfsCell[]
  maxDist: number
  wallSignature: string
}

const INITIAL_MAZE_WALLS: readonly WallSegment[] = [
  [1, 0, 1, 2],
  [0, 3, 2, 3],
  [2, 1, 4, 1],
  [3, 2, 3, 4],
  [4, 1, 4, 3],
  [2, 4, 4, 4],
]

const PHASE_BFS_END = 0.85
const PHASE_GLIDE_END = 2.75
const CYCLE_TOTAL = 3.65

function isStepBlocked(
  x: number,
  y: number,
  nx: number,
  ny: number,
  walls: readonly WallSegment[],
): boolean {
  return walls.some(([x1, y1, x2, y2]) =>
    nx !== x
      ? x1 === x2 && x1 === Math.max(x, nx) && y >= y1 && y < y2
      : y1 === y2 && y1 === Math.max(y, ny) && x >= x1 && x < x2,
  )
}

function findMazePath(walls: readonly WallSegment[]): Cell[] | null {
  const queue: Cell[][] = [[[0, 0]]]
  const visited = new Set(['0,0'])
  while (queue.length > 0) {
    const path = queue.shift()
    if (!path) break
    const lastCell = path[path.length - 1]
    if (!lastCell) continue
    const [x, y] = lastCell
    if (x === 4 && y === 4) return path
    for (const [nx, ny] of [
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
      [x, y - 1],
    ] as const) {
      if (nx < 0 || ny < 0 || nx > 4 || ny > 4) continue
      const key = `${nx},${ny}`
      if (visited.has(key) || isStepBlocked(x, y, nx, ny, walls)) continue
      visited.add(key)
      queue.push([...path, [nx, ny]])
    }
  }
  return null
}

function computeBfsLayers(walls: readonly WallSegment[]): {
  bfsCells: BfsCell[]
  maxDist: number
} {
  const distGrid = Array.from({ length: 5 }, () => Array<number>(5).fill(-1))
  distGrid[0][0] = 0
  const queue: Cell[] = [[0, 0]]
  let maxDist = 0

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break
    const [x, y] = current
    const nextDist = distGrid[y][x] + 1
    for (const [nx, ny] of [
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
      [x, y - 1],
    ] as const) {
      if (nx < 0 || ny < 0 || nx > 4 || ny > 4) continue
      if (distGrid[ny][nx] !== -1 || isStepBlocked(x, y, nx, ny, walls)) continue
      distGrid[ny][nx] = nextDist
      if (nextDist > maxDist) maxDist = nextDist
      queue.push([nx, ny])
    }
  }

  const bfsCells: BfsCell[] = []
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      bfsCells.push({ col, row, dist: distGrid[row][col] })
    }
  }
  return { bfsCells, maxDist: Math.max(1, maxDist) }
}

function carveRandom5x5Walls(): WallSegment[] {
  const N = 5
  const visited = Array.from({ length: N }, () => Array<boolean>(N).fill(false))
  const vWalls = Array.from({ length: N }, () => Array<boolean>(N - 1).fill(true))
  const hWalls = Array.from({ length: N - 1 }, () => Array<boolean>(N).fill(true))

  const carve = (x: number, y: number) => {
    visited[y][x] = true
    const dirs: readonly [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]
    const shuffled = [...dirs].sort(() => Math.random() - 0.5)
    for (const [dx, dy] of shuffled) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || visited[ny][nx]) continue
      if (dx === 1) vWalls[y][x] = false
      else if (dx === -1) vWalls[y][nx] = false
      else if (dy === 1) hWalls[y][x] = false
      else if (dy === -1) hWalls[ny][x] = false
      carve(nx, ny)
    }
  }
  carve(0, 0)

  const walls: WallSegment[] = []
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N - 1; x++) {
      if (vWalls[y][x]) walls.push([x + 1, y, x + 1, y + 1])
    }
  }
  for (let y = 0; y < N - 1; y++) {
    for (let x = 0; x < N; x++) {
      if (hWalls[y][x]) walls.push([x, y + 1, x + 1, y + 1])
    }
  }
  return walls
}

function buildMazeLayout(seedIndex: number, prevSignature?: string): MazeLayout {
  let walls: WallSegment[] =
    seedIndex === 0 ? [...INITIAL_MAZE_WALLS] : carveRandom5x5Walls()
  let wallSignature = walls.map((w) => w.join(',')).join('|')

  if (seedIndex > 0 && prevSignature) {
    let attempts = 0
    while (wallSignature === prevSignature && attempts < 4) {
      walls = carveRandom5x5Walls()
      wallSignature = walls.map((w) => w.join(',')).join('|')
      attempts += 1
    }
  }

  const path = findMazePath(walls) ?? [
    [0, 0],
    [4, 4],
  ]
  const { bfsCells, maxDist } = computeBfsLayers(walls)

  return { walls, path, bfsCells, maxDist, wallSignature }
}

export function MazeSolverMicroGrid({ lang }: { lang: Lang }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const prevSigRef = useRef<string>('')
  const [runId, setRunId] = useState(0)
  const [spinCount, setSpinCount] = useState(0)

  const maze = useMemo(() => {
    const next = buildMazeLayout(runId, prevSigRef.current)
    prevSigRef.current = next.wallSignature
    return next
  }, [runId])

  const pathCellSet = useMemo(
    () => new Set(maze.path.map(([c, r]) => `${c},${r}`)),
    [maze.path],
  )

  const rectRefs = useRef<(SVGRectElement | null)[]>([])
  const glowPathRef = useRef<SVGPathElement | null>(null)
  const strokePathRef = useRef<SVGPathElement | null>(null)
  const robotHaloRef = useRef<SVGCircleElement | null>(null)
  const robotCoreRef = useRef<SVGCircleElement | null>(null)
  const goalRingRef = useRef<SVGCircleElement | null>(null)
  const phaseTimeRef = useRef(0)

  const handleReplay = useCallback(() => {
    phaseTimeRef.current = 0
    setSpinCount((c) => c + 1)
    setRunId((n) => n + 1)
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    phaseTimeRef.current = 0
    let rafId = 0
    let isVisible = true
    let lastTime = performance.now()
    let advancingGen = false

    const applySceneAtTime = (t: number) => {
      const { path, bfsCells, maxDist } = maze
      const totalSegs = Math.max(1, path.length - 1)
      const startCell = path[0] ?? [0, 0]
      const endCell = path[path.length - 1] ?? [4, 4]
      const startX = startCell[0] * 28 + 14
      const startY = startCell[1] * 28 + 14
      const endX = endCell[0] * 28 + 14
      const endY = endCell[1] * 28 + 14

      // 1. Update 25 BFS Frontier Wave Squares
      for (let i = 0; i < bfsCells.length; i++) {
        const rect = rectRefs.current[i]
        const cell = bfsCells[i]
        if (!rect || !cell) continue

        if (cell.dist < 0) {
          rect.setAttribute('opacity', '0')
          continue
        }

        let opacity = 0
        let scale = 1

        if (t < PHASE_BFS_END) {
          const p1 = t / PHASE_BFS_END
          const waveFront = p1 * (maxDist + 1.6)
          const delta = waveFront - cell.dist
          if (delta > 0) {
            const reach = Math.min(1, delta / 1.35)
            const crest = Math.exp(-Math.pow((delta - 0.85) / 1.15, 2))
            opacity = reach * (0.1 + 0.26 * crest)
            scale = 0.6 + 0.4 * reach
          } else {
            opacity = 0
            scale = 0.6
          }
        } else if (t < PHASE_GLIDE_END) {
          const onShortest = pathCellSet.has(`${cell.col},${cell.row}`)
          opacity = onShortest ? 0.14 : 0.065
          scale = 1
        } else {
          const p3 = Math.min(1, (t - PHASE_GLIDE_END) / (CYCLE_TOTAL - PHASE_GLIDE_END))
          const onShortest = pathCellSet.has(`${cell.col},${cell.row}`)
          opacity = (onShortest ? 0.14 : 0.065) * (1 - p3)
          scale = 1
        }

        rect.setAttribute('opacity', opacity.toFixed(3))
        if (scale < 0.999) {
          const cx = cell.col * 28 + 14
          const cy = cell.row * 28 + 14
          rect.setAttribute(
            'transform',
            `translate(${cx} ${cy}) scale(${scale.toFixed(3)}) translate(${-cx} ${-cy})`,
          )
        } else {
          rect.removeAttribute('transform')
        }
      }

      // 2. Compute Continuous 60fps Interpolated Robot Position & Progressive Shortest-Path Line
      let robotX = startX
      let robotY = startY
      let pathD = ''
      let pathOpacity = 0
      let haloR = 7.6 + Math.sin(t * 9) * 0.9
      let haloOpacity = 0.36

      if (t < PHASE_BFS_END) {
        robotX = startX
        robotY = startY
        pathD = `M ${startX} ${startY}`
        pathOpacity = 0
        haloR = 7.2 + Math.sin(t * 10) * 1.1
        haloOpacity = 0.42
      } else if (t < PHASE_GLIDE_END) {
        const rawU = Math.min(
          1,
          Math.max(0, (t - PHASE_BFS_END) / (PHASE_GLIDE_END - PHASE_BFS_END)),
        )
        const smoothU = rawU * rawU * (3 - 2 * rawU)
        const u = 0.32 * rawU + 0.68 * smoothU

        const exactPos = u * totalSegs
        const segIdx = Math.min(totalSegs - 1, Math.floor(exactPos))
        const segFrac = exactPos - segIdx
        const cellA = path[segIdx] ?? startCell
        const cellB = path[Math.min(path.length - 1, segIdx + 1)] ?? cellA

        const ax = cellA[0] * 28 + 14
        const ay = cellA[1] * 28 + 14
        const bx = cellB[0] * 28 + 14
        const by = cellB[1] * 28 + 14

        robotX = ax + (bx - ax) * segFrac
        robotY = ay + (by - ay) * segFrac

        const parts = [`M ${startX} ${startY}`]
        for (let k = 1; k <= segIdx; k++) {
          const wp = path[k]
          if (wp) parts.push(`L ${wp[0] * 28 + 14} ${wp[1] * 28 + 14}`)
        }
        parts.push(`L ${robotX.toFixed(2)} ${robotY.toFixed(2)}`)
        pathD = parts.join(' ')
        pathOpacity = 1
        haloR = 8.1 + Math.sin(t * 11) * 0.85
        haloOpacity = 0.5
      } else {
        const p3 = Math.min(1, (t - PHASE_GLIDE_END) / (CYCLE_TOTAL - PHASE_GLIDE_END))
        robotX = endX
        robotY = endY
        pathD = path
          .map(([c, r], idx) => `${idx === 0 ? 'M' : 'L'} ${c * 28 + 14} ${r * 28 + 14}`)
          .join(' ')
        pathOpacity = p3 < 0.7 ? 1 : Math.max(0, 1 - (p3 - 0.7) / 0.3)
        haloR = 7.8 * (1 - p3 * 0.25)
        haloOpacity = 0.42 * (1 - p3 * 0.6)
      }

      if (glowPathRef.current && strokePathRef.current) {
        glowPathRef.current.setAttribute('d', pathD)
        glowPathRef.current.setAttribute('opacity', pathOpacity.toFixed(3))
        strokePathRef.current.setAttribute('d', pathD)
        strokePathRef.current.setAttribute('opacity', pathOpacity.toFixed(3))
      }

      if (robotCoreRef.current) {
        robotCoreRef.current.setAttribute('cx', robotX.toFixed(2))
        robotCoreRef.current.setAttribute('cy', robotY.toFixed(2))
      }

      if (robotHaloRef.current) {
        robotHaloRef.current.setAttribute('cx', robotX.toFixed(2))
        robotHaloRef.current.setAttribute('cy', robotY.toFixed(2))
        robotHaloRef.current.setAttribute('r', haloR.toFixed(2))
        robotHaloRef.current.setAttribute('opacity', haloOpacity.toFixed(3))
      }

      // 3. Goal (4,4) Expanding Emerald Completion Ring in Phase 3
      if (goalRingRef.current) {
        if (t >= PHASE_GLIDE_END) {
          const p3 = Math.min(1, (t - PHASE_GLIDE_END) / (CYCLE_TOTAL - PHASE_GLIDE_END))
          const ringEase = 1 - Math.pow(1 - p3, 2.3)
          const ringR = 4.6 + ringEase * 14.2
          const ringOpacity = (1 - p3) * 0.92
          goalRingRef.current.setAttribute('r', ringR.toFixed(2))
          goalRingRef.current.setAttribute('opacity', ringOpacity.toFixed(3))
        } else {
          goalRingRef.current.setAttribute('r', '4.6')
          goalRingRef.current.setAttribute('opacity', '0')
        }
      }
    }

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const tick = (now: number) => {
      rafId = 0
      if (!isVisible) return
      if (isMotionDisabled()) {
        applySceneAtTime(PHASE_GLIDE_END)
        return
      }

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
      lastTime = now
      phaseTimeRef.current += dt

      if (phaseTimeRef.current >= CYCLE_TOTAL && !advancingGen) {
        advancingGen = true
        phaseTimeRef.current = 0
        setRunId((n) => n + 1)
        return
      }

      applySceneAtTime(phaseTimeRef.current)
      rafId = window.requestAnimationFrame(tick)
    }

    const startLoopIfEligible = () => {
      if (isMotionDisabled()) {
        stopLoop()
        applySceneAtTime(PHASE_GLIDE_END)
        return
      }
      if (isVisible && !rafId) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    applySceneAtTime(isMotionDisabled() ? PHASE_GLIDE_END : phaseTimeRef.current)
    startLoopIfEligible()

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        isVisible = entry.isIntersecting
        if (isVisible) startLoopIfEligible()
        else stopLoop()
      },
      { threshold: 0.05 },
    )
    io.observe(container)

    const mo = new MutationObserver(() => {
      if (isMotionDisabled()) {
        stopLoop()
        applySceneAtTime(PHASE_GLIDE_END)
      } else if (isVisible) {
        startLoopIfEligible()
      }
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-motion'],
    })

    return () => {
      io.disconnect()
      mo.disconnect()
      stopLoop()
    }
  }, [maze, pathCellSet])

  return (
    <div ref={containerRef} className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Beacon pulse />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums sm:text-xs">
            {lang === 'vi' ? '16 robot · GA + RNN' : '16 robots · GA + RNN'}
          </span>
          <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-text)] tabular-nums">
            GEN {String(runId + 1).padStart(2, '0')}
          </span>
        </div>
        <button
          type="button"
          onClick={handleReplay}
          className="btn-liquid-glass inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink-primary)] transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95] sm:px-3 sm:text-xs"
          title={lang === 'vi' ? 'Chạy lại mê cung BFS mới' : 'Replay randomized BFS maze'}
        >
          <span
            className="inline-flex transition-transform duration-500 ease-[var(--ease-quint)]"
            style={{ transform: `rotate(-${spinCount * 360}deg)` }}
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          {lang === 'vi' ? 'Chạy lại' : 'Replay'}
        </button>
      </div>

      <div className="mt-3.5 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-3.5">
        <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] py-2.5 sm:p-1.5">
          <svg
            viewBox="0 0 140 140"
            className="h-[132px] w-[132px] overflow-visible sm:h-[118px] sm:w-[118px]"
            role="img"
            aria-label={
              lang === 'vi'
                ? 'Mê cung minh họa 5 × 5 với sóng tìm kiếm BFS và robot trượt liên tục 60fps'
                : 'Illustrative 5 × 5 maze with live BFS frontier wave and 60fps interpolated robot path'
            }
          >
            {/* Phase 1 BFS Distance Frontier Layer Squares */}
            <g>
              {maze.bfsCells.map((cell, idx) => (
                <rect
                  key={`${cell.col}-${cell.row}`}
                  ref={(el) => {
                    rectRefs.current[idx] = el
                  }}
                  x={cell.col * 28 + 3.5}
                  y={cell.row * 28 + 3.5}
                  width="21"
                  height="21"
                  rx="4.5"
                  fill="var(--wave-stroke)"
                  opacity="0"
                />
              ))}
            </g>

            {/* 5x5 Cell Grid Hairlines */}
            {[28, 56, 84, 112].map((pos) => (
              <g key={pos} stroke="var(--maze-grid)" strokeWidth="1">
                <line x1={pos} y1="0" x2={pos} y2="140" />
                <line x1="0" y1={pos} x2="140" y2={pos} />
              </g>
            ))}

            {/* Carved Maze Corridor Walls */}
            <g stroke="var(--maze-wall)" strokeWidth="2.3" strokeLinecap="round">
              {maze.walls.map(([x1, y1, x2, y2], idx) => (
                <line
                  key={`${runId}-${idx}`}
                  x1={x1 * 28}
                  y1={y1 * 28}
                  x2={x2 * 28}
                  y2={y2 * 28}
                />
              ))}
            </g>

            {/* Progressive Shortest-Path Glow & Core Trace */}
            <path
              ref={glowPathRef}
              d="M 14 14"
              fill="none"
              stroke="var(--wave-glow)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            />
            <path
              ref={strokePathRef}
              d="M 14 14"
              fill="none"
              stroke="var(--wave-stroke)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            />

            {/* Start Node (0,0) & Goal Node (4,4) + Goal Completion Pulse Ring */}
            <circle cx="14" cy="14" r="3.6" fill="var(--ink-muted)" />
            <circle
              ref={goalRingRef}
              cx="126"
              cy="126"
              r="4.6"
              fill="none"
              stroke="var(--telemetry-emerald)"
              strokeWidth="1.8"
              opacity="0"
            />
            <circle cx="126" cy="126" r="4.6" fill="var(--telemetry-emerald)" />

            {/* Continuous 60fps Interpolated Lead Robot Orb + Soft Glowing Outer Halo Ring */}
            <circle
              ref={robotHaloRef}
              cx="14"
              cy="14"
              r="7.8"
              fill="var(--wave-glow)"
              stroke="var(--wave-stroke)"
              strokeWidth="1.25"
              opacity="0.42"
            />
            <circle
              ref={robotCoreRef}
              data-testid="maze-robot-orb"
              cx="14"
              cy="14"
              r="4.8"
              fill="var(--wave-stroke)"
            />
          </svg>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5">
            <p className="text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Mô phỏng' : 'Simulator'}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">ROS2 · Gazebo</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5">
            <p className="text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Điều hướng' : 'Navigation'}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--accent-text)]">Pure NumPy RNN + BFS</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5">
            <p className="text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Hàm mục tiêu' : 'Fitness'}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--ink-secondary)]">
              {lang === 'vi' ? 'Đường ngắn nhất + Tránh va chạm' : 'Shortest Path + Collision Avoid'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
