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

function isThemeTransitioning(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme-transitioning') === 'true'
  )
}

function isLightThemeActive(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'light'
  )
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5))
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius)
  } else {
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + w - radius, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
    ctx.lineTo(x + w, y + h - radius)
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
    ctx.lineTo(x + radius, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
  }
}

/* ==========================================================================
   1. Authentic KLTN Shcare R9/R250 16 kHz PCG Telemetry Oscilloscope
      - 4.0s Window, NC1200 (0-1200 Hz) Derived Audio/PCG vs Raw WAV PCM16
      - BiGRU-HSMM S1 & S2 Vertical Segmentation Bands + On-Wave Labels
      - r9-signal-integrity-v1 Suspected Noise ('Nghi nhiễu' / 'Noise') Box & Cycle Exclusion
      - Normalized Shannon Energy (0-1) Sub-Track + 0s..4s Time Axis + Playhead Cursor
      - Simulated Valid-Cycle BPM-S1 (73-75 BPM, Held on Noise, '--' on Raw)
   ========================================================================== */
type PcgCursorZone = 's1' | 's2' | 'noise' | 'clean' | 'raw'

interface PcgTelemetryState {
  zone: PcgCursorZone
  bpm: number
}

const PCG_WINDOW_SEC = 4.0
const BEAT_DURATIONS = [0.8, 0.82, 0.81, 0.79] as const
const BEAT_OFFSETS = [
  0,
  BEAT_DURATIONS[0],
  BEAT_DURATIONS[0] + BEAT_DURATIONS[1],
  BEAT_DURATIONS[0] + BEAT_DURATIONS[1] + BEAT_DURATIONS[2],
] as const
const SUPER_PERIOD =
  BEAT_DURATIONS[0] + BEAT_DURATIONS[1] + BEAT_DURATIONS[2] + BEAT_DURATIONS[3] // 3.22s < 4.0s

const S1_REL_START = 0.09
const S1_REL_END = 0.22
const S1_REL_CENTER = 0.155

const S2_REL_START = 0.385
const S2_REL_END = 0.505
const S2_REL_CENTER = 0.445

const NOISE_REL_START = 0.04
const NOISE_REL_END = 0.72 // 0.68s >= 300ms r9-signal-integrity-v1 rule

function resolveBeatAtTime(t: number): {
  superIdx: number
  mod: 0 | 1 | 2 | 3
  beatStart: number
  u: number
} {
  const superIdx = Math.floor(t / SUPER_PERIOD)
  const localSuper = t - superIdx * SUPER_PERIOD
  const mod: 0 | 1 | 2 | 3 =
    localSuper < 0.8 ? 0 : localSuper < 1.62 ? 1 : localSuper < 2.43 ? 2 : 3
  const beatStart = superIdx * SUPER_PERIOD + BEAT_OFFSETS[mod]
  return {
    superIdx,
    mod,
    beatStart,
    u: t - beatStart,
  }
}

function sampleClinicalPcg(t: number, rawMix: number): number {
  const { mod, u } = resolveBeatAtTime(t)

  // Underlying physiological S1 + S2 damped multi-harmonic acoustic spindles (NC1200 0-1200 Hz)
  let cleanCardiac = Math.sin(2 * Math.PI * 3.1 * t) * 0.014

  const d1 = (u - S1_REL_CENTER) / 0.072
  if (Math.abs(d1) < 1) {
    const env1 = Math.pow(Math.cos(d1 * Math.PI * 0.5), 1.65) * Math.exp(-d1 * d1 * 0.55)
    const p1 = u - S1_REL_START
    const carrier1 =
      Math.sin(2 * Math.PI * 46 * p1) * 0.55 +
      Math.sin(2 * Math.PI * 84 * p1 + 0.4) * 0.32 +
      Math.sin(2 * Math.PI * 118 * p1) * 0.13
    cleanCardiac += env1 * carrier1 * 0.89
  }

  const d2 = (u - S2_REL_CENTER) / 0.065
  if (Math.abs(d2) < 1) {
    const env2 = Math.pow(Math.cos(d2 * Math.PI * 0.5), 1.7) * Math.exp(-d2 * d2 * 0.6)
    const p2 = u - S2_REL_START
    const carrier2 =
      Math.sin(2 * Math.PI * 74 * p2) * 0.48 +
      Math.sin(2 * Math.PI * 132 * p2 + 0.7) * 0.36 +
      Math.sin(2 * Math.PI * 168 * p2) * 0.16
    cleanCardiac += env2 * carrier2 * 0.58
  }

  let signal = cleanCardiac

  // Suspected Noise / Chestpiece Friction & Speech Artifact Burst on Beat 2 (r9-signal-integrity-v1)
  if (mod === 2 && u >= NOISE_REL_START && u <= NOISE_REL_END) {
    const nu = (u - NOISE_REL_START) / (NOISE_REL_END - NOISE_REL_START)
    const edgeWindow = Math.pow(Math.sin(Math.PI * nu), 0.55)
    const multiLobe =
      0.56 + 0.27 * Math.sin(2 * Math.PI * 3.6 * nu + 0.3) + 0.19 * Math.cos(2 * Math.PI * 6.4 * nu)
    const artifact =
      (Math.sin(2 * Math.PI * 142 * t) * 0.36 +
        Math.sin(2 * Math.PI * 238 * t + 1.3) * 0.29 +
        Math.sin(2 * Math.PI * 63 * t + 0.5) * 0.25) *
      edgeWindow *
      multiLobe
    signal = Math.tanh((cleanCardiac * 0.55 + artifact * 1.15) * 1.12) * 0.92
  }

  // Raw Unfiltered WAV PCM16 Broadband Mic Floor + Low-Frequency Baseline Wander
  if (rawMix > 0.002) {
    const rawFloor =
      Math.sin(2 * Math.PI * 0.65 * t) * 0.21 +
      Math.sin(2 * Math.PI * 50 * t) * 0.15 +
      Math.sin(2 * Math.PI * 193 * t + 0.9) * 0.14 +
      Math.cos(2 * Math.PI * 311 * t + 0.4) * 0.1
    signal = signal * (1 - rawMix * 0.22) + rawFloor * rawMix
  }

  return Math.max(-0.98, Math.min(0.98, signal))
}

function sampleNormalizedShannon(t: number, rawMix: number): number {
  // 5-tap 24ms sliding window normalized Shannon energy E(t) = (-z * ln(z)) * e in [0, 1]
  let sum = 0
  for (let k = -2; k <= 2; k++) {
    const s = sampleClinicalPcg(t + k * 0.006, rawMix)
    const z = Math.min(0.97, Math.max(1e-5, s * s * 1.28))
    const e = -z * Math.log(z) * Math.E
    sum += Math.min(1, Math.max(0, e))
  }
  const avg = sum * 0.2
  return Math.min(0.97, Math.max(0.015, Math.pow(avg, 0.88) * 0.95))
}

function computeValidCursorTelemetry(
  cursorTime: number,
  isRawMode: boolean,
): { zone: PcgCursorZone; bpm: number; s1Pulse: number; s2Pulse: number } {
  const { superIdx, mod, u } = resolveBeatAtTime(cursorTime)

  // Valid complete S1-S2-S1 BPM-S1 readout: holds last valid BPM across beat 2 ('noise')!
  const evenSuper = ((superIdx % 2) + 2) % 2 === 0
  let bpm = 74
  if (mod === 0) {
    bpm = evenSuper ? 74 : 75
  } else if (mod === 1 || mod === 2) {
    // mod === 1 and mod === 2 return identical valid BPM so value is strictly HELD during noise
    bpm = evenSuper ? 75 : 74
  } else {
    const tri = ((superIdx % 3) + 3) % 3
    bpm = tri === 0 ? 74 : tri === 1 ? 75 : 73
  }

  if (isRawMode) {
    return { zone: 'raw', bpm, s1Pulse: 0.2, s2Pulse: 0.2 }
  }

  if (mod === 2 && u >= NOISE_REL_START && u <= NOISE_REL_END) {
    return { zone: 'noise', bpm, s1Pulse: 0.18, s2Pulse: 0.18 }
  }

  const s1Pulse =
    mod !== 2 ? Math.exp(-Math.pow((u - S1_REL_CENTER) / 0.055, 2)) : 0.18
  const s2Pulse =
    mod !== 2 ? Math.exp(-Math.pow((u - S2_REL_CENTER) / 0.048, 2)) : 0.18

  if (mod !== 2 && u >= S1_REL_START && u <= S1_REL_END) {
    return { zone: 's1', bpm, s1Pulse, s2Pulse }
  }
  if (mod !== 2 && u >= S2_REL_START && u <= S2_REL_END) {
    return { zone: 's2', bpm, s1Pulse, s2Pulse }
  }
  return { zone: 'clean', bpm, s1Pulse, s2Pulse }
}

export function ShcarePcgMonitor({ lang }: { lang: Lang }) {
  const [mode, setMode] = useState<'filtered' | 'raw'>('filtered')
  const [telemetry, setTelemetry] = useState<PcgTelemetryState>({
    zone: 's2',
    bpm: 74,
  })

  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const s1PillRef = useRef<HTMLSpanElement | null>(null)
  const s2PillRef = useRef<HTMLSpanElement | null>(null)
  const s1DotRef = useRef<HTMLSpanElement | null>(null)
  const s2DotRef = useRef<HTMLSpanElement | null>(null)

  const langRef = useRef<Lang>(lang)
  const modeRef = useRef<'filtered' | 'raw'>(mode)
  const targetNoiseRef = useRef(0)
  const currentNoiseRef = useRef(0)
  const timeSecRef = useRef(0.35) // Starts with centered Noise box + 4 S1 + 3 S2 + cursor on S2
  const lastTelemetryRef = useRef<PcgTelemetryState>({ zone: 's2', bpm: 74 })
  const lastDatasetRef = useRef({
    zone: '',
    bpm: '',
    s1: -1,
    s2: -1,
    noise: -1,
  })
  const repaintNowRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    langRef.current = lang
    modeRef.current = mode
    targetNoiseRef.current = mode === 'raw' ? 1 : 0
    repaintNowRef.current?.()
  }, [lang, mode])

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
    let cachedH = 156
    let cachedDpr = 1.5
    let sampleStep = 1.5

    let tokens = {
      grid: 'rgba(148, 163, 184, 0.11)',
      waveStroke: '#60a5fa',
      waveGlow: 'rgba(96, 165, 250, 0.38)',
      waveRaw: '#94a3b8',
      inkMuted: '#93a7c2',
      s1Band: 'rgba(16, 185, 129, 0.17)',
      s1Border: 'rgba(52, 211, 153, 0.50)',
      s1Text: '#6ee7b7',
      s2Band: 'rgba(139, 92, 246, 0.18)',
      s2Border: 'rgba(167, 139, 250, 0.50)',
      s2Text: '#ddd6fe',
      noiseBand: 'rgba(244, 63, 94, 0.13)',
      noiseBorder: 'rgba(251, 113, 133, 0.72)',
      noiseText: '#fda4af',
      noiseStroke: '#fb7185',
      shannonStroke: '#34d399',
      shannonFill: 'rgba(52, 211, 153, 0.16)',
      cursor: '#fb923c',
      badgeBg: 'rgba(15, 23, 42, 0.82)',
    }

    const syncCanvasMetrics = () => {
      cachedW = canvas.clientWidth || 360
      cachedH = canvas.clientHeight || 156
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
      const light = isLightThemeActive()
      tokens = {
        grid: readCssToken(
          '--wave-grid',
          light ? 'rgba(15, 23, 42, 0.07)' : 'rgba(148, 163, 184, 0.11)',
        ),
        waveStroke: readCssToken('--wave-stroke', light ? '#2563eb' : '#60a5fa'),
        waveGlow: readCssToken(
          '--wave-glow',
          light ? 'rgba(37, 99, 235, 0.28)' : 'rgba(96, 165, 250, 0.38)',
        ),
        waveRaw: readCssToken('--wave-raw', light ? '#64748b' : '#94a3b8'),
        inkMuted: readCssToken('--ink-muted', light ? '#4f617b' : '#93a7c2'),
        s1Band: readCssToken(
          '--pcg-s1-band',
          light ? 'rgba(5, 150, 105, 0.12)' : 'rgba(16, 185, 129, 0.17)',
        ),
        s1Border: readCssToken(
          '--pcg-s1-border',
          light ? 'rgba(5, 150, 105, 0.42)' : 'rgba(52, 211, 153, 0.50)',
        ),
        s1Text: readCssToken('--pcg-s1-text', light ? '#047857' : '#6ee7b7'),
        s2Band: readCssToken(
          '--pcg-s2-band',
          light ? 'rgba(109, 40, 217, 0.11)' : 'rgba(139, 92, 246, 0.18)',
        ),
        s2Border: readCssToken(
          '--pcg-s2-border',
          light ? 'rgba(109, 40, 217, 0.40)' : 'rgba(167, 139, 250, 0.50)',
        ),
        s2Text: readCssToken('--pcg-s2-text', light ? '#5b21b6' : '#ddd6fe'),
        noiseBand: readCssToken(
          '--pcg-noise-band',
          light ? 'rgba(225, 29, 72, 0.085)' : 'rgba(244, 63, 94, 0.13)',
        ),
        noiseBorder: readCssToken(
          '--pcg-noise-border',
          light ? 'rgba(225, 29, 72, 0.56)' : 'rgba(251, 113, 133, 0.72)',
        ),
        noiseText: readCssToken('--pcg-noise-text', light ? '#be123c' : '#fda4af'),
        noiseStroke: readCssToken('--pcg-noise-stroke', light ? '#e11d48' : '#fb7185'),
        shannonStroke: readCssToken('--pcg-shannon-stroke', light ? '#059669' : '#34d399'),
        shannonFill: readCssToken(
          '--pcg-shannon-fill',
          light ? 'rgba(5, 150, 105, 0.13)' : 'rgba(52, 211, 153, 0.16)',
        ),
        cursor: readCssToken('--pcg-cursor', light ? '#ea580c' : '#fb923c'),
        badgeBg: light ? 'rgba(255, 241, 242, 0.92)' : 'rgba(28, 12, 22, 0.86)',
      }
    }

    syncCanvasMetrics()
    syncThemeColors()

    const applyBeatIndicators = (s1Level: number, s2Level: number) => {
      if (s1PillRef.current && s1DotRef.current) {
        s1PillRef.current.style.transform = `scale(${(1 + s1Level * 0.07).toFixed(3)})`
        s1DotRef.current.style.opacity = (0.4 + s1Level * 0.6).toFixed(3)
        s1DotRef.current.style.transform = `scale(${(0.9 + s1Level * 0.36).toFixed(3)})`
      }
      if (s2PillRef.current && s2DotRef.current) {
        s2PillRef.current.style.transform = `scale(${(1 + s2Level * 0.07).toFixed(3)})`
        s2DotRef.current.style.opacity = (0.4 + s2Level * 0.6).toFixed(3)
        s2DotRef.current.style.transform = `scale(${(0.9 + s2Level * 0.36).toFixed(3)})`
      }
    }

    const renderFrame = (now: number, advance: boolean) => {
      if (advance) {
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
        lastTime = now
        currentNoiseRef.current +=
          (targetNoiseRef.current - currentNoiseRef.current) * Math.min(1, dt * 8.5)
        timeSecRef.current += dt * 0.78
      } else if (isMotionDisabled()) {
        currentNoiseRef.current = targetNoiseRef.current
      }

      const tStart = timeSecRef.current
      const tEnd = tStart + PCG_WINDOW_SEC
      const rawMix = currentNoiseRef.current
      const isRawSelected = modeRef.current === 'raw'
      const segAlpha = isRawSelected ? Math.max(0, 1 - rawMix * 1.45) : Math.max(0, 1 - rawMix * 1.35)
      const isMostlyFiltered = !isRawSelected && rawMix < 0.48
      const currentLang = langRef.current

      const dpr = cachedDpr
      const width = cachedW
      const height = cachedH
      const step = sampleStep

      const padL = 27
      const padR = 8
      const plotW = Math.max(120, width - padL - padR)
      const pcgTop = 18
      const pcgBottom = Math.round(height * 0.64)
      const pcgMidY = (pcgTop + pcgBottom) * 0.5
      const pcgAmp = (pcgBottom - pcgTop) * 0.45
      const shannonTop = Math.round(height * 0.72)
      const shannonBottom = height - 16
      const shannonH = Math.max(22, shannonBottom - shannonTop)
      const compactCanvas = width < 330

      const timeToX = (sec: number) => padL + ((sec - tStart) / PCG_WINDOW_SEC) * plotW

      // Enumerate visible beats inside [tStart, tEnd]
      const s1Intervals: Array<[number, number]> = []
      const s2Intervals: Array<[number, number]> = []
      const noiseIntervals: Array<[number, number]> = []

      const firstSuper = Math.floor(tStart / SUPER_PERIOD) - 1
      const lastSuper = Math.ceil(tEnd / SUPER_PERIOD) + 1
      for (let s = firstSuper; s <= lastSuper; s++) {
        for (let mod = 0; mod < 4; mod++) {
          const bStart = s * SUPER_PERIOD + BEAT_OFFSETS[mod]
          if (mod !== 2) {
            const s1a = bStart + S1_REL_START
            const s1b = bStart + S1_REL_END
            if (Math.min(tEnd, s1b) - Math.max(tStart, s1a) >= 0.02) {
              s1Intervals.push([s1a, s1b])
            }
            const s2a = bStart + S2_REL_START
            const s2b = bStart + S2_REL_END
            if (Math.min(tEnd, s2b) - Math.max(tStart, s2a) >= 0.02) {
              s2Intervals.push([s2a, s2b])
            }
          } else {
            const na = bStart + NOISE_REL_START
            const nb = bStart + NOISE_REL_END
            if (Math.min(tEnd, nb) - Math.max(tStart, na) >= 0.03) {
              noiseIntervals.push([na, nb])
            }
          }
        }
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      // 1. Precision Clinical Grid (Upper PCG Track + Lower Shannon Sub-Track)
      ctx.strokeStyle = tokens.grid
      ctx.lineWidth = 1
      ctx.beginPath()
      for (const gy of [pcgTop, pcgMidY, pcgBottom, shannonTop, shannonBottom]) {
        ctx.moveTo(padL, gy)
        ctx.lineTo(padL + plotW, gy)
      }
      for (let i = 0; i <= 8; i++) {
        const gx = padL + (plotW * i) / 8
        ctx.moveTo(gx, pcgTop)
        ctx.lineTo(gx, pcgBottom)
        if (i % 2 === 0) {
          ctx.moveTo(gx, shannonTop)
          ctx.lineTo(gx, shannonBottom)
        }
      }
      ctx.stroke()

      // 2. Left Gutter Y-Axis Scale (+1 / 0 / -1 for Filtered DSP, +0.2 / 0 / -0.2 for Raw PCM16)
      ctx.fillStyle = tokens.inkMuted
      ctx.font = '500 9px "JetBrains Mono", monospace'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      const yMaxLabel = isMostlyFiltered ? '+1' : '+.2'
      const yMinLabel = isMostlyFiltered ? '-1' : '-.2'
      ctx.fillText(yMaxLabel, padL - 4, pcgTop + 2)
      ctx.fillText('0', padL - 4, pcgMidY)
      ctx.fillText(yMinLabel, padL - 4, pcgBottom - 1)
      ctx.fillText('1', padL - 4, shannonTop + 3)
      ctx.fillText('0', padL - 4, shannonBottom - 1)

      // 3. Bottom Time-Axis Labels (0s .. 4s)
      ctx.font = '500 9px "JetBrains Mono", monospace'
      ctx.textBaseline = 'alphabetic'
      for (let sec = 0; sec <= 4; sec++) {
        const tx = padL + (plotW * sec) / 4
        ctx.textAlign = sec === 0 ? 'left' : sec === 4 ? 'right' : 'center'
        ctx.fillText(`${sec}s`, tx, height - 3)
      }

      // Clip plot viewport so scrolling bands, waveforms & labels stay razor-clean inside [padL, padL + plotW]
      ctx.save()
      ctx.beginPath()
      ctx.rect(padL, 0, plotW, height - 13)
      ctx.clip()

      // 4. R9 Segmentation Overlays (S1 Bands, S2 Bands, and Suspected Noise Bounding Box)
      if (segAlpha > 0.02) {
        ctx.save()
        ctx.globalAlpha = segAlpha

        // 4a. Suspected Noise ('Nghi nhiễu' / 'Noise') Bounding Box spanning PCG + Shannon tracks
        const noiseLabel = currentLang === 'vi' ? 'Nghi nhiễu' : 'Noise'
        const fullNoiseBoxW = ((NOISE_REL_END - NOISE_REL_START) / PCG_WINDOW_SEC) * plotW
        const drawnNoisePills: Array<[number, number]> = []

        for (const [na, nb] of noiseIntervals) {
          const x1 = Math.max(padL + 0.5, timeToX(na))
          const x2 = Math.min(padL + plotW - 0.5, timeToX(nb))
          const bw = x2 - x1
          if (bw < 4) continue

          const boxTop = pcgTop - 2
          const boxH = shannonBottom - boxTop

          drawRoundedRect(ctx, x1, boxTop, bw, boxH, 6)
          ctx.fillStyle = tokens.noiseBand
          ctx.fill()

          ctx.save()
          ctx.setLineDash([4, 3])
          ctx.strokeStyle = tokens.noiseBorder
          ctx.lineWidth = 1.15
          ctx.stroke()
          ctx.restore()

          // Crisp Floating Header Capsule Badge (only when box is unclipped enough so edge clamp never intrudes on neighbor beats)
          ctx.font = `700 ${compactCanvas ? '8px' : '9.5px'} "JetBrains Mono", monospace`
          const textW = ctx.measureText(noiseLabel).width
          const pillW = textW + (compactCanvas ? 8 : 12)
          const minVisibleForPill = Math.min(pillW - 4, fullNoiseBoxW * 0.78)

          if (bw >= minVisibleForPill) {
            const pillH = 13.5
            const visibleCenter = (x1 + x2) * 0.5
            const pillX = Math.max(
              padL + 2,
              Math.min(padL + plotW - pillW - 2, visibleCenter - pillW * 0.5),
            )
            const pillY = 2.5
            drawnNoisePills.push([pillX - 9, pillX + pillW + 9])

            drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 6.5)
            ctx.fillStyle = tokens.badgeBg
            ctx.fill()
            drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 6.5)
            ctx.fillStyle = tokens.noiseBand
            ctx.fill()
            ctx.strokeStyle = tokens.noiseBorder
            ctx.lineWidth = 1
            ctx.stroke()

            ctx.fillStyle = tokens.noiseText
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(noiseLabel, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.3)
          }
        }

        // 4b. Clean S1 Vertical Highlight Bands + Floating 'S1' Labels
        ctx.font = `700 ${compactCanvas ? '9.5px' : '10px'} "JetBrains Mono", monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (const [s1a, s1b] of s1Intervals) {
          const rawX1 = timeToX(s1a)
          const rawX2 = timeToX(s1b)
          const x1 = Math.max(padL, rawX1)
          const x2 = Math.min(padL + plotW, rawX2)
          const bw = x2 - x1
          if (bw < 2) continue

          drawRoundedRect(ctx, x1, pcgTop, bw, pcgBottom - pcgTop, 4)
          ctx.fillStyle = tokens.s1Band
          ctx.fill()

          ctx.strokeStyle = tokens.s1Border
          ctx.lineWidth = 1.15
          ctx.beginPath()
          ctx.moveTo(x1 + 1, pcgTop + 0.5)
          ctx.lineTo(x2 - 1, pcgTop + 0.5)
          ctx.moveTo(x1 + 1, pcgBottom - 0.5)
          ctx.lineTo(x2 - 1, pcgBottom - 0.5)
          ctx.stroke()

          const cx = (rawX1 + rawX2) * 0.5
          if (
            cx >= padL + 7 &&
            cx <= padL + plotW - 7 &&
            !drawnNoisePills.some(([a, b]) => cx >= a && cx <= b)
          ) {
            ctx.fillStyle = tokens.s1Text
            ctx.fillText('S1', cx, 9.5)
          }
        }

        // 4c. Clean S2 Vertical Highlight Bands + Floating 'S2' Labels
        for (const [s2a, s2b] of s2Intervals) {
          const rawX1 = timeToX(s2a)
          const rawX2 = timeToX(s2b)
          const x1 = Math.max(padL, rawX1)
          const x2 = Math.min(padL + plotW, rawX2)
          const bw = x2 - x1
          if (bw < 2) continue

          drawRoundedRect(ctx, x1, pcgTop, bw, pcgBottom - pcgTop, 4)
          ctx.fillStyle = tokens.s2Band
          ctx.fill()

          ctx.strokeStyle = tokens.s2Border
          ctx.lineWidth = 1.15
          ctx.beginPath()
          ctx.moveTo(x1 + 1, pcgTop + 0.5)
          ctx.lineTo(x2 - 1, pcgTop + 0.5)
          ctx.moveTo(x1 + 1, pcgBottom - 0.5)
          ctx.lineTo(x2 - 1, pcgBottom - 0.5)
          ctx.stroke()

          const cx = (rawX1 + rawX2) * 0.5
          if (
            cx >= padL + 7 &&
            cx <= padL + plotW - 7 &&
            !drawnNoisePills.some(([a, b]) => cx >= a && cx <= b)
          ) {
            ctx.fillStyle = tokens.s2Text
            ctx.fillText('S2', cx, 9.5)
          }
        }

        ctx.restore()
      }

      // 5. Upper Track Waveform: Filtered PCG NC1200 (0-1200 Hz) or Raw WAV PCM16
      const mainStroke = isMostlyFiltered ? tokens.waveStroke : tokens.waveRaw
      const mainGlow = isMostlyFiltered ? tokens.waveGlow : 'rgba(148, 163, 184, 0.22)'

      const tracePcgPath = () => {
        ctx.beginPath()
        let lastX = padL
        for (let px = padL; px <= padL + plotW; px += step) {
          const sec = tStart + ((px - padL) / plotW) * PCG_WINDOW_SEC
          const y = pcgMidY - sampleClinicalPcg(sec, rawMix) * pcgAmp
          if (px === padL) ctx.moveTo(px, y)
          else ctx.lineTo(px, y)
          lastX = px
        }
        if (lastX < padL + plotW) {
          const endY = pcgMidY - sampleClinicalPcg(tEnd, rawMix) * pcgAmp
          ctx.lineTo(padL + plotW, endY)
        }
      }

      tracePcgPath()
      ctx.strokeStyle = mainGlow
      ctx.lineWidth = 4.6
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.strokeStyle = mainStroke
      ctx.lineWidth = 1.85
      ctx.stroke()

      // Highlight Waveform Segments Inside 'Nghi nhiễu' Boxes in Rose-Coral Stroke
      if (segAlpha > 0.08 && noiseIntervals.length > 0) {
        for (const [na, nb] of noiseIntervals) {
          const nx1 = Math.max(padL, timeToX(na))
          const nx2 = Math.min(padL + plotW, timeToX(nb))
          if (nx2 - nx1 < 2) continue
          ctx.save()
          ctx.globalAlpha = segAlpha
          ctx.beginPath()
          ctx.rect(nx1, pcgTop - 2, nx2 - nx1, pcgBottom - pcgTop + 4)
          ctx.clip()
          tracePcgPath()
          ctx.strokeStyle = tokens.noiseStroke
          ctx.lineWidth = 1.95
          ctx.lineJoin = 'round'
          ctx.stroke()
          ctx.restore()
        }
      }

      // 6. Lower Sub-Track: Normalized Shannon Energy (0-1) Curve & Area Fill
      ctx.beginPath()
      ctx.moveTo(padL, shannonBottom)
      const shannonPts: Array<[number, number]> = []
      const shannonStep = step * 1.25
      let lastSx = padL
      for (let px = padL; px <= padL + plotW; px += shannonStep) {
        const sec = tStart + ((px - padL) / plotW) * PCG_WINDOW_SEC
        const eVal = sampleNormalizedShannon(sec, rawMix)
        const sy = shannonBottom - eVal * shannonH
        shannonPts.push([px, sy])
        ctx.lineTo(px, sy)
        lastSx = px
      }
      if (lastSx < padL + plotW) {
        const endE = sampleNormalizedShannon(tEnd, rawMix)
        const endSy = shannonBottom - endE * shannonH
        shannonPts.push([padL + plotW, endSy])
        ctx.lineTo(padL + plotW, endSy)
      }
      ctx.lineTo(padL + plotW, shannonBottom)
      ctx.closePath()
      ctx.fillStyle = tokens.shannonFill
      ctx.fill()

      if (shannonPts.length > 1) {
        ctx.beginPath()
        ctx.moveTo(shannonPts[0][0], shannonPts[0][1])
        for (let i = 1; i < shannonPts.length; i++) {
          ctx.lineTo(shannonPts[i][0], shannonPts[i][1])
        }
        ctx.strokeStyle = tokens.shannonStroke
        ctx.lineWidth = 1.5
        ctx.lineJoin = 'round'
        ctx.stroke()
      }

      // Sub-track micro-caption 'Shannon (0-1)'
      ctx.font = '600 8.5px "JetBrains Mono", monospace'
      ctx.fillStyle = tokens.inkMuted
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText('Shannon (0–1)', padL + 4, shannonTop + 2)

      // 7. Vertical Inspection Playhead Cursor at 62% of 4.0s Frame
      const cursorRatio = 0.62
      const cursorX = padL + plotW * cursorRatio
      const cursorTime = tStart + PCG_WINDOW_SEC * cursorRatio
      const cursorPcgY = pcgMidY - sampleClinicalPcg(cursorTime, rawMix) * pcgAmp
      const cursorShannonY =
        shannonBottom - sampleNormalizedShannon(cursorTime, rawMix) * shannonH

      ctx.save()
      ctx.strokeStyle = tokens.cursor
      ctx.lineWidth = 1.45
      ctx.beginPath()
      ctx.moveTo(cursorX, pcgTop - 2)
      ctx.lineTo(cursorX, shannonBottom)
      ctx.stroke()

      // Playhead Cursor Glowing Orb on PCG Waveform + Sub-dot on Shannon Envelope
      ctx.globalAlpha = 0.28
      ctx.beginPath()
      ctx.arc(cursorX, cursorPcgY, 6.6, 0, Math.PI * 2)
      ctx.fillStyle = tokens.cursor
      ctx.fill()

      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(cursorX, cursorPcgY, 3.3, 0, Math.PI * 2)
      ctx.fillStyle = tokens.cursor
      ctx.fill()

      ctx.beginPath()
      ctx.arc(cursorX, cursorPcgY, 1.25, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()

      ctx.beginPath()
      ctx.arc(cursorX, cursorShannonY, 2.2, 0, Math.PI * 2)
      ctx.fillStyle = tokens.cursor
      ctx.fill()
      ctx.restore()

      ctx.restore() // end plot clip
      ctx.restore() // end DPR scale

      // 8. Discrete Cursor Zone, Valid BPM-S1 & Dataset Sync (Zero 60fps React Re-render Thrashing!)
      const nextTel = computeValidCursorTelemetry(cursorTime, isRawSelected)
      const motionOn = !isMotionDisabled()
      applyBeatIndicators(
        motionOn ? nextTel.s1Pulse : 0.22,
        motionOn ? nextTel.s2Pulse : 0.22,
      )

      const s1Count = isRawSelected ? 0 : s1Intervals.length
      const s2Count = isRawSelected ? 0 : s2Intervals.length
      const noiseCount = isRawSelected ? 0 : noiseIntervals.length
      const bpmAttr = isRawSelected ? '--' : String(nextTel.bpm)

      const ds = lastDatasetRef.current
      if (ds.zone !== nextTel.zone) {
        ds.zone = nextTel.zone
        canvas.dataset.pcgZone = nextTel.zone
      }
      if (ds.bpm !== bpmAttr) {
        ds.bpm = bpmAttr
        canvas.dataset.pcgBpm = bpmAttr
      }
      if (ds.s1 !== s1Count) {
        ds.s1 = s1Count
        canvas.dataset.pcgS1Count = String(s1Count)
      }
      if (ds.s2 !== s2Count) {
        ds.s2 = s2Count
        canvas.dataset.pcgS2Count = String(s2Count)
      }
      if (ds.noise !== noiseCount) {
        ds.noise = noiseCount
        canvas.dataset.pcgNoiseCount = String(noiseCount)
      }

      const prevTel = lastTelemetryRef.current
      if (prevTel.zone !== nextTel.zone || prevTel.bpm !== nextTel.bpm) {
        lastTelemetryRef.current = { zone: nextTel.zone, bpm: nextTel.bpm }
        setTelemetry({ zone: nextTel.zone, bpm: nextTel.bpm })
      }
    }

    repaintNowRef.current = () => {
      renderFrame(performance.now(), false)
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
      if (isThemeTransitioning()) {
        // Freeze live-DOM canvas mutations during 440ms ViewTransition wave so GPU caches static texture at 60+ FPS
        lastTime = now
        rafId = window.requestAnimationFrame(tick)
        return
      }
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

    // Synchronous single-frame repaint inside document.startViewTransition before GPU texture capture
    const onSyncTheme = () => {
      syncThemeColors()
      renderFrame(performance.now(), false)
    }
    window.addEventListener('ngb-theme-sync', onSyncTheme)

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
            if (!rafId && !isThemeTransitioning()) renderFrame(performance.now(), false)
          })
        : null
    ro?.observe(canvas)

    const mo = new MutationObserver(() => {
      if (isThemeTransitioning()) return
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
      attributeFilter: ['data-theme', 'data-motion', 'data-theme-transitioning'],
    })

    return () => {
      repaintNowRef.current = null
      window.removeEventListener('ngb-theme-sync', onSyncTheme)
      ro?.disconnect()
      io.disconnect()
      mo.disconnect()
      stopLoop()
    }
  }, [])

  const effectiveZone: PcgCursorZone = mode === 'raw' ? 'raw' : telemetry.zone

  const cursorMainText =
    effectiveZone === 's1'
      ? lang === 'vi'
        ? 'S1 đang phát'
        : 'S1 Detected'
      : effectiveZone === 's2'
        ? lang === 'vi'
          ? 'S2 đang phát'
          : 'S2 Detected'
        : effectiveZone === 'noise'
          ? lang === 'vi'
            ? 'Đoạn nghi nhiễu'
            : 'Suspected Noise'
          : effectiveZone === 'raw'
            ? lang === 'vi'
              ? 'WAV gốc PCM16'
              : 'Raw WAV PCM16'
            : lang === 'vi'
              ? 'Chu kỳ tim sạch'
              : 'Clean Cardiac Cycle'

  const cursorSubText =
    effectiveZone === 's1'
      ? lang === 'vi'
        ? 'Tiếng tim đầu · R9'
        : '1st heart sound · R9'
      : effectiveZone === 's2'
        ? lang === 'vi'
          ? 'Tiếng tim hai · R9'
          : '2nd heart sound · R9'
        : effectiveZone === 'noise'
          ? lang === 'vi'
            ? 'Loại khỏi tính BPM'
            : 'Excluded from BPM'
          : effectiveZone === 'raw'
            ? lang === 'vi'
              ? 'Không gắn nhãn S1/S2'
              : 'Unlabeled raw audio'
            : lang === 'vi'
              ? 'PCG đã lọc · 0–1200 Hz'
              : 'Filtered · 0–1200 Hz'

  const cursorCardStyle =
    effectiveZone === 's1'
      ? {
          borderColor: 'var(--pcg-s1-border, rgba(52, 211, 153, 0.45))',
          backgroundColor: 'var(--pcg-s1-band, rgba(16, 185, 129, 0.14))',
        }
      : effectiveZone === 's2'
        ? {
            borderColor: 'var(--pcg-s2-border, rgba(167, 139, 250, 0.45))',
            backgroundColor: 'var(--pcg-s2-band, rgba(139, 92, 246, 0.14))',
          }
        : effectiveZone === 'noise'
          ? {
              borderColor: 'var(--pcg-noise-border, rgba(251, 113, 133, 0.60))',
              backgroundColor: 'var(--pcg-noise-band, rgba(244, 63, 94, 0.12))',
            }
          : undefined

  const cursorTitleStyle =
    effectiveZone === 's1'
      ? { color: 'var(--pcg-s1-text, var(--telemetry-emerald))' }
      : effectiveZone === 's2'
        ? { color: 'var(--pcg-s2-text, var(--accent-text))' }
        : effectiveZone === 'noise'
          ? { color: 'var(--pcg-noise-text, #fb7185)' }
          : undefined

  const bpmSubText =
    mode === 'raw'
      ? lang === 'vi'
        ? 'Bật lọc DSP để đo'
        : 'Enable DSP mode'
      : effectiveZone === 'noise'
        ? lang === 'vi'
          ? 'Giữ số · Bỏ đoạn nhiễu'
          : 'Held · Noise excluded'
        : lang === 'vi'
          ? 'Chu kỳ S1–S1 hợp lệ'
          : 'Valid S1–S1 cycles'

  return (
    <div ref={containerRef} data-testid="shcare-pcg-monitor" className="min-w-0">
      <LiquidGlassCard className="rounded-[24px] p-3.5 sm:p-4">
        {/* A. Strict Single-Row Clinical Header Bar */}
        <div
          data-testid="pcg-header-row"
          className="flex flex-nowrap items-center justify-between gap-2"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Beacon pulse />
              <span className="truncate font-mono text-[10.5px] leading-tight font-bold tracking-normal text-[var(--ink-primary)] uppercase tabular-nums sm:text-xs sm:tracking-wider">
                PCG · 16 kHz I2S
              </span>
            </div>
            <p
              data-testid="pcg-passband-tag"
              className="mt-0.5 truncate pl-0 font-mono text-[9px] leading-tight font-semibold tracking-tight text-[var(--accent-text)] tabular-nums sm:pl-3.5 sm:text-[10px] sm:tracking-normal"
            >
              {mode === 'filtered'
                ? 'NC1200 · 0–1200 Hz · 4s'
                : lang === 'vi'
                  ? 'WAV gốc PCM16 · 4s'
                  : 'Raw WAV PCM16 · 4s'}
            </p>
          </div>

          <div className="shrink-0">
            <Segments
              id="shcare-pcg-pill"
              label={lang === 'vi' ? 'Chế độ tín hiệu PCG' : 'PCG signal mode'}
              items={[
                { id: 'raw', label: lang === 'vi' ? 'Tín hiệu gốc' : 'Raw PCM16' },
                { id: 'filtered', label: lang === 'vi' ? 'Đã lọc DSP' : 'Filtered DSP' },
              ]}
              value={mode}
              onChange={setMode}
              compact
            />
          </div>
        </div>

        {/* B. Two-Track 4.0s Clinical Oscilloscope Canvas (NC1200 0-1200 Hz + Shannon 0-1) */}
        <div className="mt-2.5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] px-2 py-1.5">
          <canvas
            ref={canvasRef}
            data-testid="shcare-pcg-canvas"
            className="block h-[150px] w-full sm:h-[156px]"
            role="img"
            aria-label={
              mode === 'filtered'
                ? lang === 'vi'
                  ? 'Tâm thanh đồ Shcare 0–1200 Hz (NC1200) khung 4 giây với phân đoạn S1, S2, vùng nghi nhiễu và năng lượng Shannon 0 đến 1'
                  : 'Shcare 0–1200 Hz (NC1200) 4-second PCG waveform with S1, S2 segmentation, suspected noise region, and normalized Shannon energy'
                : lang === 'vi'
                  ? 'Tín hiệu WAV gốc PCM16 16 kHz chưa gắn nhãn phân đoạn S1 S2'
                  : 'Unlabeled 16 kHz raw WAV PCM16 heart-sound waveform before NC1200 filtering'
            }
          />
        </div>

        {/* C. Live Playhead Telemetry & Simulated Valid-Cycle BPM-S1 Readout Cards */}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div
            data-testid="pcg-cursor-status"
            style={cursorCardStyle}
            className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 py-1.5 transition-colors duration-200"
          >
            <p className="font-mono text-[9.5px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Tại con trỏ' : 'At Cursor'}
            </p>
            <p
              style={cursorTitleStyle}
              className="mt-0.5 truncate text-[12px] leading-tight font-bold text-[var(--ink-primary)] sm:text-[12.5px]"
            >
              {cursorMainText}
            </p>
            <p className="mt-0.5 truncate text-[10.5px] leading-snug text-[var(--ink-muted)]">
              {cursorSubText}
            </p>
          </div>

          <div
            data-testid="pcg-bpm-readout"
            className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 py-1.5"
          >
            <p className="font-mono text-[9.5px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Nhịp tim mô phỏng' : 'Simulated BPM-S1'}
            </p>
            <p className="mt-0.5 font-mono text-[13.5px] leading-tight font-extrabold text-[var(--ink-primary)] tabular-nums sm:text-[15px]">
              {mode === 'raw' ? '— BPM' : `${telemetry.bpm} BPM`}
            </p>
            <p
              style={
                mode === 'filtered' && effectiveZone === 'noise'
                  ? { color: 'var(--pcg-noise-text, #fb7185)' }
                  : undefined
              }
              className="mt-0.5 truncate text-[10.5px] leading-snug font-medium text-[var(--ink-muted)]"
            >
              {bpmSubText}
            </p>
          </div>
        </div>

        {/* D. Clinical Segmentation Legend Strip */}
        <div
          data-testid="pcg-legend-strip"
          className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[11px] text-[var(--ink-muted)]"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span
              ref={s1PillRef}
              style={{
                borderColor: 'var(--pcg-s1-border, rgba(52, 211, 153, 0.50))',
                backgroundColor: 'var(--pcg-s1-band, rgba(16, 185, 129, 0.16))',
                color: 'var(--pcg-s1-text, var(--telemetry-emerald))',
              }}
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums will-change-transform"
            >
              <span
                ref={s1DotRef}
                aria-hidden="true"
                className="size-1.5 rounded-full bg-[var(--telemetry-emerald)]"
              />
              S1
            </span>

            <span
              ref={s2PillRef}
              style={{
                borderColor: 'var(--pcg-s2-border, rgba(167, 139, 250, 0.50))',
                backgroundColor: 'var(--pcg-s2-band, rgba(139, 92, 246, 0.16))',
                color: 'var(--pcg-s2-text, var(--accent-text))',
              }}
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums will-change-transform"
            >
              <span
                ref={s2DotRef}
                aria-hidden="true"
                style={{ backgroundColor: 'var(--pcg-s2-text, #a78bfa)' }}
                className="size-1.5 rounded-full"
              />
              S2
            </span>

            <span
              style={{
                borderColor: 'var(--pcg-noise-border, rgba(251, 113, 133, 0.65))',
                backgroundColor: 'var(--pcg-noise-band, rgba(244, 63, 94, 0.13))',
                color: 'var(--pcg-noise-text, #fb7185)',
              }}
              className="inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-0.5 font-mono text-[10px] font-bold"
            >
              {lang === 'vi' ? 'Nghi nhiễu' : 'Noise'}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-secondary)]">
              <span
                aria-hidden="true"
                style={{ backgroundColor: 'var(--pcg-shannon-stroke, #34d399)' }}
                className="h-[2px] w-2.5 rounded-full"
              />
              Shannon 0–1
            </span>
          </div>

          <span className="font-mono text-[10.5px] font-semibold text-[var(--accent-text)] tabular-nums">
            {mode === 'filtered' ? 'Shcare R9 · NC1200' : 'WAV PCM16 · 16 kHz'}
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
      if (advance) {
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
        lastTime = now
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
      if (isThemeTransitioning()) {
        lastTime = now
        rafId = window.requestAnimationFrame(tick)
        return
      }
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

    // Synchronous single-frame repaint inside document.startViewTransition before GPU texture capture
    const onSyncTheme = () => {
      syncThemeColors()
      renderFrame(performance.now(), false)
    }
    window.addEventListener('ngb-theme-sync', onSyncTheme)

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
            if (!rafId && !isThemeTransitioning()) renderFrame(performance.now(), false)
          })
        : null
    ro?.observe(canvas)

    const mo = new MutationObserver(() => {
      if (isThemeTransitioning()) return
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
      attributeFilter: ['data-theme', 'data-motion', 'data-theme-transitioning'],
    })

    return () => {
      window.removeEventListener('ngb-theme-sync', onSyncTheme)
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
      if (isThemeTransitioning()) {
        lastTime = now
        rafId = window.requestAnimationFrame(tick)
        return
      }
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
      if (isThemeTransitioning()) return
      if (isMotionDisabled()) {
        stopLoop()
        applySceneAtTime(PHASE_GLIDE_END)
      } else if (isVisible) {
        startLoopIfEligible()
      }
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-motion', 'data-theme-transitioning'],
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

/* ==========================================================================
   4. BITLINE Audio DSP Engine Micro-Simulator (60fps Zero-Reflow FFT 0-48 kHz
      Hi-Res Authenticity Verifier + Dual Stereo True-Peak L/R Meters)
   ========================================================================== */
const BITLINE_FFT_BINS = 30

function computeBitlineBinLevel(
  binIndex: number,
  phase: number,
  hiResMix: number,
): { level: number; freqKhz: number } {
  const freqKhz = ((binIndex + 0.5) / BITLINE_FFT_BINS) * 48
  const normF = freqKhz / 48

  // Organic multi-harmonic musical envelope (bass + vocal presence + ultrasonic overtones)
  const bassPulse = 0.5 + 0.5 * Math.sin(phase * 3.4 - normF * 3.1)
  const midTransient = 0.5 + 0.5 * Math.sin(phase * 5.9 + binIndex * 0.72)
  const microHarmonic = 0.5 + 0.5 * Math.cos(phase * 8.6 - binIndex * 1.18)

  let masterLevel = 0.05
  if (freqKhz <= 20) {
    const tilt = 0.86 - (freqKhz / 20) * 0.25
    masterLevel =
      tilt * (0.64 + 0.22 * bassPulse + 0.14 * midTransient) + 0.04 * microHarmonic
  } else if (freqKhz <= 36.8) {
    const uFrac = (freqKhz - 20) / 16.8
    const shelf = 0.56 * Math.pow(1 - uFrac * 0.76, 1.28)
    masterLevel =
      shelf * (0.55 + 0.27 * midTransient + 0.18 * microHarmonic) + 0.03
  } else {
    const tailFrac = Math.min(1, (freqKhz - 36.8) / 11.2)
    masterLevel = 0.13 * Math.pow(1 - tailFrac, 2.1) * (0.6 + 0.4 * microHarmonic) + 0.032
  }

  // Windows Shared / Fake Upsample 22.05 kHz brickwall truncation + CAudioLimiter compression
  let resampledLevel = masterLevel
  if (freqKhz <= 21.0) {
    resampledLevel = Math.min(0.93, masterLevel * 1.04 + 0.02)
  } else if (freqKhz <= 22.6) {
    const skirt = 1 - (freqKhz - 21.0) / 1.6
    resampledLevel = 0.036 + Math.max(0, skirt) * masterLevel * 0.55
  } else {
    resampledLevel = 0.032 + 0.012 * microHarmonic
  }

  const level = Math.max(
    0.03,
    Math.min(0.95, resampledLevel + (masterLevel - resampledLevel) * hiResMix),
  )
  return { level, freqKhz }
}

export function BitlineAudioDspMonitor({ lang }: { lang: Lang }) {
  const [bitPerfect, setBitPerfect] = useState(true)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const bitPerfectRef = useRef(true)
  const langRef = useRef<Lang>(lang)
  const hiResMixRef = useRef(1)
  const phaseRef = useRef(0.4)
  const peakHoldLRef = useRef(0.82)
  const peakHoldRRef = useRef(0.8)
  const frameCountRef = useRef(0)
  const redrawStaticRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    bitPerfectRef.current = bitPerfect
    if (canvasRef.current) {
      canvasRef.current.dataset.bitlineMode = bitPerfect ? 'exclusive' : 'shared'
      canvasRef.current.dataset.bitlineCutoffKhz = bitPerfect ? '36.8' : '22.0'
    }
    redrawStaticRef.current?.()
  }, [bitPerfect])

  useEffect(() => {
    langRef.current = lang
    redrawStaticRef.current?.()
  }, [lang])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let isVisible = true
    let lastTime = performance.now()
    let cachedW = 280
    let cachedH = 112
    let cachedDpr = 1.5

    let tokens = {
      grid: 'rgba(148, 163, 184, 0.10)',
      inkMuted: '#93a7c2',
      audibleBar: '#38bdf8',
      ultrasonicBar: '#34d399',
      ultrasonicBand: 'rgba(16, 185, 129, 0.13)',
      cutoffLine: '#f59e0b',
      cutoffBand: 'rgba(245, 158, 11, 0.14)',
      peakSafe: '#34d399',
      peakWarn: '#f59e0b',
      noiseBar: 'rgba(148, 163, 184, 0.28)',
      pillOkBg: 'rgba(6, 34, 29, 0.88)',
      pillWarnBg: 'rgba(40, 24, 7, 0.90)',
    }

    const syncCanvasMetrics = () => {
      cachedW = canvas.clientWidth || 280
      cachedH = canvas.clientHeight || 112
      const isMobileScreen = cachedW < 420 || window.innerWidth < 768
      cachedDpr = Math.min(window.devicePixelRatio || 1, isMobileScreen ? 1.5 : 2)
      const pw = Math.round(cachedW * cachedDpr)
      const ph = Math.round(cachedH * cachedDpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
    }

    const syncThemeColors = () => {
      const light = isLightThemeActive()
      tokens = {
        grid: readCssToken(
          '--wave-grid',
          light ? 'rgba(15, 23, 42, 0.07)' : 'rgba(148, 163, 184, 0.10)',
        ),
        inkMuted: readCssToken('--ink-muted', light ? '#4f617b' : '#93a7c2'),
        audibleBar: readCssToken('--dsp-audible-bar', light ? '#2563eb' : '#38bdf8'),
        ultrasonicBar: readCssToken('--dsp-ultrasonic-bar', light ? '#059669' : '#34d399'),
        ultrasonicBand: readCssToken(
          '--dsp-ultrasonic-band',
          light ? 'rgba(5, 150, 105, 0.11)' : 'rgba(16, 185, 129, 0.13)',
        ),
        cutoffLine: readCssToken('--dsp-cutoff-line', light ? '#d97706' : '#f59e0b'),
        cutoffBand: readCssToken(
          '--dsp-cutoff-band',
          light ? 'rgba(217, 119, 6, 0.12)' : 'rgba(245, 158, 11, 0.14)',
        ),
        peakSafe: readCssToken('--dsp-peak-safe', light ? '#059669' : '#34d399'),
        peakWarn: readCssToken('--dsp-peak-warn', light ? '#d97706' : '#f59e0b'),
        noiseBar: light ? 'rgba(100, 116, 139, 0.30)' : 'rgba(148, 163, 184, 0.28)',
        pillOkBg: light ? 'rgba(236, 253, 245, 0.94)' : 'rgba(6, 34, 29, 0.88)',
        pillWarnBg: light ? 'rgba(255, 251, 235, 0.95)' : 'rgba(40, 24, 7, 0.90)',
      }
    }

    syncCanvasMetrics()
    syncThemeColors()

    canvas.dataset.bitlineMode = bitPerfectRef.current ? 'exclusive' : 'shared'
    canvas.dataset.bitlineCutoffKhz = bitPerfectRef.current ? '36.8' : '22.0'
    canvas.dataset.bitlineFrame = '0'

    const renderFrame = (now: number, advance: boolean) => {
      const targetMix = bitPerfectRef.current ? 1 : 0
      if (advance) {
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
        lastTime = now
        phaseRef.current += dt * 1.15
        hiResMixRef.current += (targetMix - hiResMixRef.current) * Math.min(1, dt * 10.5)
        frameCountRef.current += 1
        if (frameCountRef.current === 1 || frameCountRef.current % 6 === 0) {
          canvas.dataset.bitlineFrame = String(frameCountRef.current)
        }
      } else if (isMotionDisabled()) {
        hiResMixRef.current = targetMix
      }

      const phase = phaseRef.current
      const hiResMix = hiResMixRef.current
      const isExclusive = bitPerfectRef.current
      const currentLang = langRef.current
      const width = cachedW
      const height = cachedH
      const dpr = cachedDpr

      const meterW = Math.max(32, Math.min(42, Math.round(width * 0.175)))
      const fftLeft = 3
      const fftRight = Math.max(fftLeft + 100, width - meterW - 7)
      const fftW = fftRight - fftLeft
      const fftTop = 18
      const fftBottom = height - 13
      const fftH = Math.max(48, fftBottom - fftTop)
      const freqToX = (khz: number) => fftLeft + (khz / 48) * fftW

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      // 1. Subtle Calibration Grid
      ctx.strokeStyle = tokens.grid
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let row = 0; row <= 3; row++) {
        const gy = fftTop + (fftH * row) / 3
        ctx.moveTo(fftLeft, gy)
        ctx.lineTo(fftRight, gy)
      }
      for (const khz of [16, 22.05, 36.8]) {
        const gx = freqToX(khz)
        ctx.moveTo(gx, fftTop)
        ctx.lineTo(gx, fftBottom)
      }
      const sepX = fftRight + 4
      ctx.moveTo(sepX, 4)
      ctx.lineTo(sepX, height - 4)
      ctx.stroke()

      // 2. Ultrasonic Hi-Res Zone (20 - 36.8 kHz) vs Shared 22.05 kHz Brickwall Zone
      if (hiResMix > 0.04) {
        const x20 = freqToX(20)
        const x368 = freqToX(36.8)
        ctx.save()
        ctx.globalAlpha = hiResMix
        drawRoundedRect(ctx, x20, fftTop, x368 - x20, fftH, 4)
        ctx.fillStyle = tokens.ultrasonicBand
        ctx.fill()

        // Flat Kaiser-Sinc 0.0001 dB passband reference line
        ctx.setLineDash([3, 3])
        ctx.strokeStyle = tokens.ultrasonicBar
        ctx.globalAlpha = hiResMix * 0.48
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(fftLeft, fftTop + fftH * 0.16)
        ctx.lineTo(x368, fftTop + fftH * 0.16)
        ctx.stroke()
        ctx.restore()
      }

      const cutoffMix = 1 - hiResMix
      if (cutoffMix > 0.04) {
        const x22 = freqToX(22.05)
        ctx.save()
        ctx.globalAlpha = cutoffMix
        drawRoundedRect(ctx, x22, fftTop, fftRight - x22, fftH, 4)
        ctx.fillStyle = tokens.cutoffBand
        ctx.fill()

        ctx.setLineDash([3.5, 2.5])
        ctx.strokeStyle = tokens.cutoffLine
        ctx.lineWidth = 1.35
        ctx.beginPath()
        ctx.moveTo(x22, fftTop - 1)
        ctx.lineTo(x22, fftBottom)
        ctx.stroke()
        ctx.restore()
      }

      // 3. 30 Real-Time FFT Rounded Bars + Spectral Crest Curve
      const slotW = fftW / BITLINE_FFT_BINS
      const barW = Math.max(2, slotW * 0.68)
      const crestPts: Array<[number, number]> = []

      for (let i = 0; i < BITLINE_FFT_BINS; i++) {
        const { level, freqKhz } = computeBitlineBinLevel(i, phase, hiResMix)
        const barH = Math.max(2.5, level * fftH)
        const bx = fftLeft + i * slotW + (slotW - barW) * 0.5
        const by = fftBottom - barH
        crestPts.push([bx + barW * 0.5, by])

        if (freqKhz <= 20) {
          ctx.fillStyle = tokens.audibleBar
        } else if (freqKhz <= 37.2 && hiResMix > 0.32) {
          ctx.fillStyle = tokens.ultrasonicBar
        } else if (freqKhz > 22.05 && hiResMix <= 0.32) {
          ctx.fillStyle = tokens.noiseBar
        } else {
          ctx.fillStyle = hiResMix > 0.5 ? tokens.ultrasonicBar : tokens.audibleBar
        }

        drawRoundedRect(ctx, bx, by, barW, barH, Math.min(2, barW * 0.45))
        ctx.fill()
      }

      if (crestPts.length > 1) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(crestPts[0][0], crestPts[0][1])
        for (let i = 1; i < crestPts.length; i++) {
          ctx.lineTo(crestPts[i][0], crestPts[i][1])
        }
        ctx.strokeStyle = isExclusive ? tokens.ultrasonicBar : tokens.cutoffLine
        ctx.globalAlpha = 0.72
        ctx.lineWidth = 1.25
        ctx.lineJoin = 'round'
        ctx.stroke()
        ctx.restore()
      }

      // 4. Top Spectral Status Pill Badge
      const badgeLabel = isExclusive
        ? currentLang === 'vi'
          ? 'HI-RES THẬT · 36.8 kHz'
          : 'TRUE HI-RES · 36.8 kHz'
        : currentLang === 'vi'
          ? 'CẮT PHỔ 22 kHz · HẠ MẪU'
          : '22 kHz CUTOFF · RESAMPLED'
      ctx.font = `700 ${fftW < 185 ? '7.5px' : '8.5px'} "JetBrains Mono", monospace`
      const badgeTextW = ctx.measureText(badgeLabel).width
      const badgeW = Math.min(fftW - 2, badgeTextW + 10)
      const badgeH = 13.5
      const badgeX = fftLeft + 1
      const badgeY = 1.5

      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 6.5)
      ctx.fillStyle = isExclusive ? tokens.pillOkBg : tokens.pillWarnBg
      ctx.fill()
      ctx.strokeStyle = isExclusive ? tokens.ultrasonicBar : tokens.cutoffLine
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.fillStyle = isExclusive ? tokens.ultrasonicBar : tokens.cutoffLine
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(badgeLabel, badgeX + 5, badgeY + badgeH * 0.5 + 0.3)

      // 5. Bottom Frequency Axis Micro-Labels (0k / 16k / 22k / 36.8k / 48k)
      ctx.font = '500 7.8px "JetBrains Mono", monospace'
      ctx.fillStyle = tokens.inkMuted
      ctx.textBaseline = 'alphabetic'
      const axisY = height - 2
      ctx.textAlign = 'left'
      ctx.fillText('0k', fftLeft, axisY)
      if (fftW >= 170) {
        ctx.textAlign = 'center'
        ctx.fillText('16k', freqToX(16), axisY)
      }
      ctx.textAlign = 'center'
      ctx.fillStyle = !isExclusive ? tokens.cutoffLine : tokens.inkMuted
      ctx.fillText('22k', freqToX(22.05), axisY)
      ctx.fillStyle = isExclusive ? tokens.ultrasonicBar : tokens.inkMuted
      ctx.fillText(fftW >= 180 ? '36.8k' : '37k', freqToX(36.8), axisY)
      ctx.fillStyle = tokens.inkMuted
      ctx.textAlign = 'right'
      ctx.fillText('48k', fftRight, axisY)

      // 6. Right Dual Stereo L / R True-Peak Meters (-0.30 dBTP vs Limiter -0.14 dB)
      const meterAreaX = sepX + 4
      const meterAreaW = Math.max(22, width - meterAreaX - 2)
      const colW = Math.max(5.5, Math.min(9, (meterAreaW - 5) * 0.5))
      const lx = meterAreaX + (meterAreaW - colW * 2 - 4) * 0.5
      const rx = lx + colW + 4

      const rawL =
        0.68 + 0.16 * Math.sin(phase * 4.3) + 0.08 * Math.cos(phase * 9.1)
      const rawR =
        0.66 + 0.17 * Math.sin(phase * 4.1 + 0.65) + 0.08 * Math.sin(phase * 8.4)
      const levelL = isExclusive
        ? Math.min(0.86, Math.max(0.28, rawL * 0.92))
        : Math.min(0.97, Math.max(0.42, rawL * 1.07 + 0.06))
      const levelR = isExclusive
        ? Math.min(0.85, Math.max(0.26, rawR * 0.91))
        : Math.min(0.97, Math.max(0.4, rawR * 1.06 + 0.06))

      if (advance) {
        peakHoldLRef.current = Math.max(levelL, peakHoldLRef.current - 0.0045)
        peakHoldRRef.current = Math.max(levelR, peakHoldRRef.current - 0.0045)
      } else {
        peakHoldLRef.current = isExclusive ? 0.85 : 0.96
        peakHoldRRef.current = isExclusive ? 0.83 : 0.95
      }

      const meterColor = isExclusive ? tokens.peakSafe : tokens.peakWarn
      ctx.font = '700 7.5px "JetBrains Mono", monospace'
      ctx.fillStyle = meterColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(isExclusive ? '-0.3' : 'LIM', meterAreaX + meterAreaW * 0.5, 8.5)

      const drawMeterChannel = (
        x: number,
        lvl: number,
        peak: number,
        chLabel: 'L' | 'R',
      ) => {
        drawRoundedRect(ctx, x, fftTop, colW, fftH, 2.5)
        ctx.fillStyle = tokens.grid
        ctx.fill()

        const fillH = Math.max(3, lvl * fftH)
        drawRoundedRect(ctx, x, fftBottom - fillH, colW, fillH, 2.5)
        ctx.fillStyle = meterColor
        ctx.fill()

        const peakY = Math.max(fftTop + 1, fftBottom - peak * fftH)
        ctx.strokeStyle = meterColor
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(x - 0.5, peakY)
        ctx.lineTo(x + colW + 0.5, peakY)
        ctx.stroke()

        ctx.font = '600 7.8px "JetBrains Mono", monospace'
        ctx.fillStyle = tokens.inkMuted
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(chLabel, x + colW * 0.5, axisY)
      }

      drawMeterChannel(lx, levelL, peakHoldLRef.current, 'L')
      drawMeterChannel(rx, levelR, peakHoldRRef.current, 'R')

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
      if (isThemeTransitioning()) {
        lastTime = now
        rafId = window.requestAnimationFrame(tick)
        return
      }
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

    redrawStaticRef.current = () => {
      if (!rafId && !isThemeTransitioning()) {
        renderFrame(performance.now(), false)
      }
    }

    const onSyncTheme = () => {
      syncThemeColors()
      renderFrame(performance.now(), false)
    }
    window.addEventListener('ngb-theme-sync', onSyncTheme)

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
            if (!rafId && !isThemeTransitioning()) renderFrame(performance.now(), false)
          })
        : null
    ro?.observe(canvas)

    const mo = new MutationObserver(() => {
      if (isThemeTransitioning()) return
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
      attributeFilter: ['data-theme', 'data-motion', 'data-theme-transitioning'],
    })

    return () => {
      redrawStaticRef.current = null
      window.removeEventListener('ngb-theme-sync', onSyncTheme)
      ro?.disconnect()
      io.disconnect()
      mo.disconnect()
      stopLoop()
    }
  }, [])

  const dspCells = [
    {
      name: 'WASAPI',
      note: bitPerfect ? 'Exclusive 24-bit' : 'Shared · Mixer',
      warn: !bitPerfect,
    },
    {
      name: 'Kaiser-Sinc',
      note: '384-tap · SIMD',
      warn: false,
    },
    {
      name: 'Peace EQ 64',
      note: '16k-tap · 0 ms',
      warn: false,
    },
    {
      name: 'True-Peak',
      note: bitPerfect ? '-0.30 dBTP TPDF' : 'Limiter -0.14dB',
      warn: !bitPerfect,
    },
  ]

  return (
    <div
      ref={containerRef}
      data-testid="bitline-dsp-monitor"
      className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex size-2 shrink-0 rounded-full ${
              bitPerfect
                ? 'bg-[var(--telemetry-emerald)] shadow-[0_0_10px_var(--telemetry-emerald)]'
                : 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.75)]'
            }`}
          />
          <span
            aria-live="polite"
            className="truncate font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums sm:text-xs"
          >
            {bitPerfect
              ? 'WASAPI EXCLUSIVE · 96 KHZ / 24-BIT'
              : lang === 'vi'
                ? 'WINDOWS SHARED · CẮT PHỔ 22 KHZ'
                : 'WINDOWS SHARED · 22 KHZ CUTOFF'}
          </span>
        </div>

        <button
          type="button"
          data-testid="bitline-mode-toggle"
          aria-pressed={bitPerfect}
          onClick={() => setBitPerfect((prev) => !prev)}
          className={`min-h-8 shrink-0 rounded-full border px-3 py-1 text-[11.5px] font-semibold transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95] sm:px-3.5 sm:text-xs ${
            bitPerfect
              ? 'btn-liquid-glass text-[var(--ink-primary)]'
              : 'border-amber-500/60 bg-amber-500/18 text-amber-800 shadow-[0_4px_14px_-3px_rgba(245,158,11,0.35)] dark:text-amber-200'
          }`}
        >
          {bitPerfect
            ? lang === 'vi'
              ? 'Thử Upsample giả (22 kHz)'
              : 'Test 22 kHz Cutoff'
            : lang === 'vi'
              ? 'Bật Bit-Perfect (96 kHz)'
              : 'Enable Bit-Perfect'}
        </button>
      </div>

      <div className="mt-3 grid items-stretch gap-2.5 sm:mt-3.5 sm:grid-cols-[1.05fr_1fr] sm:gap-3">
        <div className="flex items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] px-2 py-2">
          <canvas
            ref={canvasRef}
            data-testid="bitline-dsp-canvas"
            className="block h-[108px] w-full sm:h-[116px]"
            role="img"
            aria-label={
              bitPerfect
                ? lang === 'vi'
                  ? 'Phổ tần FFT BITLINE 0 đến 48 kHz xác nhận nhạc Hi-Res 96 kHz thật với dải siêu âm 36.8 kHz và đồng hồ True-Peak -0.30 dBTP'
                  : 'BITLINE 0 to 48 kHz FFT spectrum confirming true 96 kHz Hi-Res audio up to 36.8 kHz with -0.30 dBTP True-Peak stereo meters'
                : lang === 'vi'
                  ? 'Phổ tần FFT BITLINE phát hiện vách cắt cứng 22 kHz do hạ mẫu Windows Shared hoặc file upsample giả'
                  : 'BITLINE FFT spectrum detecting a 22 kHz brickwall cutoff from Windows Shared resampling or fake Hi-Res transcoding'
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {dspCells.map((cell) => (
            <div
              key={cell.name}
              className={`flex min-w-0 flex-col justify-center rounded-xl border px-2 py-2 font-mono transition duration-250 ${
                cell.warn
                  ? 'border-amber-500/70 bg-amber-500/16 text-amber-800 shadow-[0_0_16px_-4px_rgba(245,158,11,0.45)] dark:text-amber-200'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
              }`}
            >
              <p className="truncate text-[11px] leading-tight font-semibold tracking-tight sm:text-xs sm:tracking-normal">
                {cell.name}
              </p>
              <p
                className={`mt-0.5 truncate text-[10px] leading-snug tracking-tight sm:text-[10.5px] ${
                  cell.warn
                    ? 'text-amber-800/90 dark:text-amber-200/90'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {cell.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ==========================================================================
   5. XE OM PTB · KROMA V3 Micro-Studio (60fps MediaPipe WASM 478-Landmark
      3D Face Mesh + atan2 Head-Roll Y2K AR Visor + WebGL2 Kawase LUT Wipe)
   ========================================================================== */
interface FaceNode3D {
  x: number
  y: number
  z: number
  anchor?: boolean
  tag?: string
  dx?: number
  dy?: number
}

// Canonical symmetric 3D anatomical face mesh subset corresponding to MediaPipe 478-pt indices
const FACE_NODES_3D: readonly FaceNode3D[] = [
  { x: 0, y: -0.82, z: 0.22, anchor: true, tag: '#10', dx: 4, dy: -3 }, // 0: Forehead crown #10
  { x: -0.44, y: -0.66, z: 0.12 }, // 1: L upper forehead
  { x: 0.44, y: -0.66, z: 0.12 }, // 2: R upper forehead
  { x: -0.72, y: -0.22, z: -0.06, anchor: true }, // 3: L temple #234
  { x: 0.72, y: -0.22, z: -0.06, anchor: true }, // 4: R temple #454
  { x: -0.44, y: -0.44, z: 0.34 }, // 5: L brow
  { x: 0.44, y: -0.44, z: 0.34 }, // 6: R brow
  { x: 0, y: -0.34, z: 0.46, anchor: true, tag: '#168', dx: 5, dy: -1 }, // 7: Glabella / Nose bridge #168
  { x: -0.49, y: -0.22, z: 0.31, anchor: true, tag: '#33', dx: -17, dy: -4 }, // 8: L outer eye #33
  { x: -0.18, y: -0.21, z: 0.38, anchor: true }, // 9: L inner eye #133
  { x: 0.18, y: -0.21, z: 0.38, anchor: true }, // 10: R inner eye #362
  { x: 0.49, y: -0.22, z: 0.31, anchor: true, tag: '#263', dx: 4, dy: -4 }, // 11: R outer eye #263
  { x: 0, y: 0.07, z: 0.62, anchor: true }, // 12: Nose tip #1
  { x: -0.63, y: 0.15, z: 0.15 }, // 13: L cheek #116
  { x: 0.63, y: 0.15, z: 0.15 }, // 14: R cheek #345
  { x: -0.29, y: 0.39, z: 0.35 }, // 15: L mouth #61
  { x: 0.29, y: 0.39, z: 0.35 }, // 16: R mouth #291
  { x: 0, y: 0.33, z: 0.44, anchor: true }, // 17: Upper lip #13
  { x: 0, y: 0.48, z: 0.42, anchor: true }, // 18: Lower lip #14
  { x: -0.47, y: 0.58, z: 0.08 }, // 19: L jaw
  { x: 0.47, y: 0.58, z: 0.08 }, // 20: R jaw
  { x: 0, y: 0.82, z: 0.24, anchor: true, tag: '#152', dx: 5, dy: 2 }, // 21: Chin #152
]

const FACE_TRIANGLES: readonly (readonly [number, number, number])[] = [
  [0, 1, 5],
  [0, 5, 7],
  [0, 7, 6],
  [0, 6, 2],
  [1, 3, 5],
  [2, 6, 4],
  [3, 8, 5],
  [5, 8, 9],
  [5, 9, 7],
  [7, 10, 6],
  [6, 10, 11],
  [6, 11, 4],
  [3, 13, 8],
  [4, 11, 14],
  [8, 13, 12],
  [8, 12, 9],
  [9, 12, 7],
  [7, 12, 10],
  [10, 12, 11],
  [11, 12, 14],
  [13, 15, 12],
  [12, 15, 17],
  [12, 17, 16],
  [12, 16, 14],
  [15, 18, 17],
  [17, 18, 16],
  [13, 19, 15],
  [14, 16, 20],
  [15, 19, 18],
  [16, 18, 20],
  [19, 21, 18],
  [18, 21, 20],
]

export function XeOmFaceArMicroStudio({ lang }: { lang: Lang }) {
  const [arLutActive, setArLutActive] = useState(true)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const arLutRef = useRef(true)
  const langRef = useRef<Lang>(lang)
  const arMixRef = useRef(1)
  const phaseRef = useRef(0.25)
  const frameCountRef = useRef(0)
  const redrawStaticRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    arLutRef.current = arLutActive
    if (canvasRef.current) {
      canvasRef.current.dataset.xeomMode = arLutActive ? 'ar-lut' : 'raw-mesh'
    }
    redrawStaticRef.current?.()
  }, [arLutActive])

  useEffect(() => {
    langRef.current = lang
    redrawStaticRef.current?.()
  }, [lang])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let isVisible = true
    let lastTime = performance.now()
    let cachedW = 120
    let cachedH = 120
    let cachedDpr = 1.5

    let tokens = {
      grid: 'rgba(148, 163, 184, 0.10)',
      inkMuted: '#93a7c2',
      meshWire: 'rgba(56, 189, 248, 0.58)',
      anchorDot: '#34d399',
      visorStroke: '#e0f2fe',
      visorFill: 'rgba(56, 189, 248, 0.28)',
      lutWarm: 'rgba(251, 146, 60, 0.22)',
      reticle: 'rgba(148, 163, 184, 0.45)',
    }

    const syncCanvasMetrics = () => {
      cachedW = canvas.clientWidth || 120
      cachedH = canvas.clientHeight || 120
      const isMobileScreen = window.innerWidth < 768
      cachedDpr = Math.min(window.devicePixelRatio || 1, isMobileScreen ? 1.5 : 2)
      const pw = Math.round(cachedW * cachedDpr)
      const ph = Math.round(cachedH * cachedDpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
    }

    const syncThemeColors = () => {
      const light = isLightThemeActive()
      tokens = {
        grid: readCssToken(
          '--wave-grid',
          light ? 'rgba(15, 23, 42, 0.07)' : 'rgba(148, 163, 184, 0.10)',
        ),
        inkMuted: readCssToken('--ink-muted', light ? '#4f617b' : '#93a7c2'),
        meshWire: readCssToken(
          '--ar-mesh-wire',
          light ? 'rgba(37, 99, 235, 0.56)' : 'rgba(56, 189, 248, 0.58)',
        ),
        anchorDot: readCssToken('--ar-anchor-dot', light ? '#059669' : '#34d399'),
        visorStroke: readCssToken('--ar-visor-stroke', light ? '#1e3a8a' : '#e0f2fe'),
        visorFill: readCssToken(
          '--ar-visor-fill',
          light ? 'rgba(37, 99, 235, 0.20)' : 'rgba(56, 189, 248, 0.28)',
        ),
        lutWarm: readCssToken(
          '--ar-lut-warm',
          light ? 'rgba(234, 88, 12, 0.16)' : 'rgba(251, 146, 60, 0.22)',
        ),
        reticle: light ? 'rgba(37, 99, 235, 0.40)' : 'rgba(148, 163, 184, 0.45)',
      }
    }

    syncCanvasMetrics()
    syncThemeColors()

    canvas.dataset.xeomMode = arLutRef.current ? 'ar-lut' : 'raw-mesh'
    canvas.dataset.xeomFrame = '0'

    const renderFrame = (now: number, advance: boolean) => {
      const targetAr = arLutRef.current ? 1 : 0
      if (advance) {
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
        lastTime = now
        phaseRef.current += dt * 1.1
        arMixRef.current += (targetAr - arMixRef.current) * Math.min(1, dt * 10.5)
        frameCountRef.current += 1
        if (frameCountRef.current === 1 || frameCountRef.current % 6 === 0) {
          canvas.dataset.xeomFrame = String(frameCountRef.current)
        }
      } else if (isMotionDisabled()) {
        arMixRef.current = targetAr
      }

      const phase = phaseRef.current
      const arMix = arMixRef.current
      const currentLang = langRef.current
      const width = cachedW
      const height = cachedH
      const dpr = cachedDpr

      const cx = width * (arMix > 0.2 ? 0.47 : 0.5)
      const cy = height * 0.465
      const scale = Math.min(width, height) * 0.4

      const rollDeg = Math.sin(phase * 1.32) * 10.5
      const rollRad = (rollDeg * Math.PI) / 180
      const yawRad = Math.sin(phase * 0.86 + 0.5) * 0.2
      const pitchRad = Math.cos(phase * 1.04) * 0.07

      const cosY = Math.cos(yawRad)
      const sinY = Math.sin(yawRad)
      const cosP = Math.cos(pitchRad)
      const sinP = Math.sin(pitchRad)
      const cosR = Math.cos(rollRad)
      const sinR = Math.sin(rollRad)

      const projected: Array<[number, number]> = FACE_NODES_3D.map((pt) => {
        // Yaw (Y) -> Pitch (X) -> Roll (Z) + perspective
        const x1 = pt.x * cosY + pt.z * sinY
        const z1 = -pt.x * sinY + pt.z * cosY
        const y2 = pt.y * cosP - z1 * sinP
        const z2 = pt.y * sinP + z1 * cosP
        const x3 = x1 * cosR - y2 * sinR
        const y3 = x1 * sinR + y2 * cosR
        const persp = 2.4 / (2.4 - z2 * 0.36)
        return [cx + x3 * scale * persp, cy + y3 * scale * persp]
      })

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      // 1. Subtle Optical Grid
      ctx.strokeStyle = tokens.grid
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(width * 0.5, 6)
      ctx.lineTo(width * 0.5, height - 15)
      ctx.moveTo(6, cy)
      ctx.lineTo(width - 6, cy)
      ctx.stroke()

      // 2. WebGL2 Kawase Studio Color Before/After Split-Wipe (when arMix > 0.03)
      const splitRatio = 0.5 + 0.3 * Math.sin(phase * 0.92)
      const splitX = 8 + (width - 22) * splitRatio
      if (arMix > 0.03) {
        ctx.save()
        ctx.globalAlpha = arMix
        drawRoundedRect(ctx, splitX, 5, Math.max(0, width - 5 - splitX), height - 19, 5)
        ctx.fillStyle = tokens.lutWarm
        ctx.fill()

        ctx.strokeStyle = tokens.visorStroke
        ctx.globalAlpha = arMix * 0.62
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(splitX, 6)
        ctx.lineTo(splitX, height - 15)
        ctx.stroke()

        // Split handle diamond
        ctx.fillStyle = tokens.visorStroke
        ctx.beginPath()
        ctx.arc(splitX, 11, 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // 3. Viewfinder Optical Corner Brackets
      const bPad = 5
      const bLen = 8
      const bBottom = height - 15
      ctx.strokeStyle = tokens.reticle
      ctx.lineWidth = 1.2
      ctx.beginPath()
      // Top-left
      ctx.moveTo(bPad, bPad + bLen)
      ctx.lineTo(bPad, bPad)
      ctx.lineTo(bPad + bLen, bPad)
      // Top-right
      ctx.moveTo(width - bPad - bLen, bPad)
      ctx.lineTo(width - bPad, bPad)
      ctx.lineTo(width - bPad, bPad + bLen)
      // Bottom-left
      ctx.moveTo(bPad, bBottom - bLen)
      ctx.lineTo(bPad, bBottom)
      ctx.lineTo(bPad + bLen, bBottom)
      // Bottom-right
      ctx.moveTo(width - bPad - bLen, bBottom)
      ctx.lineTo(width - bPad, bBottom)
      ctx.lineTo(width - bPad, bBottom - bLen)
      ctx.stroke()

      // 4. Triangulated 478-pt Geometric Wireframe Mesh
      ctx.strokeStyle = tokens.meshWire
      ctx.lineWidth = arMix < 0.5 ? 1.05 : 0.85
      ctx.lineJoin = 'round'
      ctx.beginPath()
      for (const [a, b, c] of FACE_TRIANGLES) {
        const pa = projected[a]
        const pb = projected[b]
        const pc = projected[c]
        if (!pa || !pb || !pc) continue
        ctx.moveTo(pa[0], pa[1])
        ctx.lineTo(pb[0], pb[1])
        ctx.lineTo(pc[0], pc[1])
        ctx.closePath()
      }
      ctx.stroke()

      // Inter-ocular roll vector axis (#33 -> #263)
      const lOuter = projected[8]
      const lInner = projected[9]
      const rInner = projected[10]
      const rOuter = projected[11]
      const eyeL: [number, number] = [
        (lOuter[0] + lInner[0]) * 0.5,
        (lOuter[1] + lInner[1]) * 0.5,
      ]
      const eyeR: [number, number] = [
        (rOuter[0] + rInner[0]) * 0.5,
        (rOuter[1] + rInner[1]) * 0.5,
      ]
      const eyeDx = eyeR[0] - eyeL[0]
      const eyeDy = eyeR[1] - eyeL[1]
      const eyeAngle = Math.atan2(eyeDy, eyeDx)
      const eyeDist = Math.max(16, Math.hypot(eyeDx, eyeDy))
      const eyeMidX = (eyeL[0] + eyeR[0]) * 0.5
      const eyeMidY = (eyeL[1] + eyeR[1]) * 0.5

      ctx.save()
      ctx.setLineDash([2.5, 2.5])
      ctx.strokeStyle = tokens.anchorDot
      ctx.globalAlpha = 0.65
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(lOuter[0] - Math.cos(eyeAngle) * 7, lOuter[1] - Math.sin(eyeAngle) * 7)
      ctx.lineTo(rOuter[0] + Math.cos(eyeAngle) * 7, rOuter[1] + Math.sin(eyeAngle) * 7)
      ctx.stroke()
      ctx.restore()

      // 5. Anatomical Landmark Anchor Dots
      const dotPulse = 1.65 + 0.35 * Math.sin(phase * 4.5)
      for (let i = 0; i < FACE_NODES_3D.length; i++) {
        const node = FACE_NODES_3D[i]
        const pt = projected[i]
        if (!node || !pt || !node.anchor) continue
        ctx.beginPath()
        ctx.arc(pt[0], pt[1], dotPulse, 0, Math.PI * 2)
        ctx.fillStyle = tokens.anchorDot
        ctx.fill()
      }

      // 6a. Y2K Chrome Vector AR Visor locked 1:1 to atan2(eyeDy, eyeDx) + 4-Cut Strip Gauge
      if (arMix > 0.04) {
        ctx.save()
        ctx.globalAlpha = arMix
        ctx.translate(eyeMidX, eyeMidY)
        ctx.rotate(eyeAngle)

        const lensW = eyeDist * 0.62
        const lensH = eyeDist * 0.34
        const bridgeGap = eyeDist * 0.14

        // Left & Right wraparound Y2K lenses
        drawRoundedRect(ctx, -bridgeGap * 0.5 - lensW, -lensH * 0.52, lensW, lensH, lensH * 0.44)
        ctx.fillStyle = tokens.visorFill
        ctx.fill()
        ctx.strokeStyle = tokens.visorStroke
        ctx.lineWidth = 1.35
        ctx.stroke()

        drawRoundedRect(ctx, bridgeGap * 0.5, -lensH * 0.52, lensW, lensH, lensH * 0.44)
        ctx.fillStyle = tokens.visorFill
        ctx.fill()
        ctx.strokeStyle = tokens.visorStroke
        ctx.lineWidth = 1.35
        ctx.stroke()

        // Chrome nose bridge + specular lens glints
        ctx.beginPath()
        ctx.moveTo(-bridgeGap * 0.5, -lensH * 0.08)
        ctx.quadraticCurveTo(0, -lensH * 0.32, bridgeGap * 0.5, -lensH * 0.08)
        ctx.moveTo(-bridgeGap * 0.5 - lensW * 0.72, -lensH * 0.24)
        ctx.lineTo(-bridgeGap * 0.5 - lensW * 0.42, lensH * 0.2)
        ctx.moveTo(bridgeGap * 0.5 + lensW * 0.28, -lensH * 0.24)
        ctx.lineTo(bridgeGap * 0.5 + lensW * 0.58, lensH * 0.2)
        ctx.strokeStyle = tokens.visorStroke
        ctx.lineWidth = 1.15
        ctx.stroke()
        ctx.restore()

        // Mini 4-Cut 300 DPI Strip Gauge along right inner margin
        const activeSlot = Math.floor((phase * 0.9) % 4)
        const stripX = width - 13
        const stripTop = 12
        ctx.save()
        ctx.globalAlpha = arMix * 0.9
        for (let s = 0; s < 4; s++) {
          const sy = stripTop + s * 11
          drawRoundedRect(ctx, stripX, sy, 6, 8.5, 1.5)
          ctx.fillStyle = s === activeSlot ? tokens.anchorDot : tokens.grid
          ctx.fill()
          ctx.strokeStyle = tokens.reticle
          ctx.lineWidth = 0.8
          ctx.stroke()
        }
        ctx.restore()
      }

      // 6b. Raw 478 Mesh Landmark Index Callouts (#10, #33, #168, #263, #152)
      const rawMix = 1 - arMix
      if (rawMix > 0.22) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, rawMix * 1.2)
        ctx.font = '700 7.2px "JetBrains Mono", monospace'
        ctx.fillStyle = tokens.anchorDot
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        for (let i = 0; i < FACE_NODES_3D.length; i++) {
          const node = FACE_NODES_3D[i]
          const pt = projected[i]
          if (!node || !pt || !node.tag) continue
          const lx = Math.max(4, Math.min(width - 23, pt[0] + (node.dx ?? 4)))
          const ly = Math.max(10, Math.min(height - 19, pt[1] + (node.dy ?? 0)))
          ctx.fillText(node.tag, lx, ly)
        }
        ctx.restore()
      }

      // 7. Bottom HUD Telemetry Micro-Readout
      const sign = rollDeg >= 0 ? '+' : ''
      const hudText =
        arMix >= 0.5
          ? `ROLL ${sign}${rollDeg.toFixed(1)}° · LUT`
          : currentLang === 'vi'
            ? 'RAW MESH · 12 NEO'
            : 'RAW MESH · 12 PTS'
      ctx.font = '600 7.8px "JetBrains Mono", monospace'
      ctx.fillStyle = tokens.inkMuted
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(hudText, width * 0.5, height - 3)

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
      if (isThemeTransitioning()) {
        lastTime = now
        rafId = window.requestAnimationFrame(tick)
        return
      }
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

    redrawStaticRef.current = () => {
      if (!rafId && !isThemeTransitioning()) {
        renderFrame(performance.now(), false)
      }
    }

    const onSyncTheme = () => {
      syncThemeColors()
      renderFrame(performance.now(), false)
    }
    window.addEventListener('ngb-theme-sync', onSyncTheme)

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
            if (!rafId && !isThemeTransitioning()) renderFrame(performance.now(), false)
          })
        : null
    ro?.observe(canvas)

    const mo = new MutationObserver(() => {
      if (isThemeTransitioning()) return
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
      attributeFilter: ['data-theme', 'data-motion', 'data-theme-transitioning'],
    })

    return () => {
      redrawStaticRef.current = null
      window.removeEventListener('ngb-theme-sync', onSyncTheme)
      ro?.disconnect()
      io.disconnect()
      mo.disconnect()
      stopLoop()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      data-testid="xeom-ar-monitor"
      className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Beacon pulse />
          <span className="truncate font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums sm:text-xs">
            {lang === 'vi' ? 'WASM 478 MỐC · WEBGL2' : '478-PT WASM · WEBGL2'}
          </span>
        </div>

        <button
          type="button"
          data-testid="xeom-ar-toggle"
          aria-pressed={arLutActive}
          onClick={() => setArLutActive((prev) => !prev)}
          className="btn-liquid-glass inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink-primary)] transition duration-200 ease-[var(--ease-liquid)] hover:-translate-y-0.5 active:scale-[0.95] sm:px-3 sm:text-xs"
        >
          {arLutActive
            ? lang === 'vi'
              ? 'Lưới 478 mốc gốc'
              : 'Raw 478 Mesh'
            : lang === 'vi'
              ? 'AR + Màu WebGL2'
              : 'AR + Kawase LUT'}
        </button>
      </div>

      <div className="mt-3.5 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-3.5">
        <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] py-2.5 sm:p-1.5">
          <canvas
            ref={canvasRef}
            data-testid="xeom-ar-canvas"
            className="block h-[132px] w-[132px] sm:h-[120px] sm:w-[120px]"
            role="img"
            aria-label={
              arLutActive
                ? lang === 'vi'
                  ? 'Khung ngắm AI MediaPipe WASM 478 điểm mốc tự xoay kính AR theo góc nghiêng mắt atan2 và quét màu WebGL2 Kawase'
                  : 'MediaPipe WASM 478-landmark Face AR viewfinder rotating vector glasses via atan2 eye roll with WebGL2 Kawase LUT split wipe'
                : lang === 'vi'
                  ? 'Lưới tam giác khuôn mặt 478 điểm mốc 3D gốc với 12 điểm neo giải phẫu MediaPipe WASM'
                  : 'Raw 3D triangulated 478-point face mesh with 12 anatomical MediaPipe WASM anchors'
            }
          />
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5">
            <p className="text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Thị giác AI Biên' : 'Edge Vision'}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
              {lang === 'vi' ? 'MediaPipe WASM · 478 mốc' : 'MediaPipe WASM · 478-pt'}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5">
            <p className="text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Đồ họa & Xuất ảnh' : 'Graphics & Export'}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--accent-text)]">
              WebGL2 Kawase · 300 DPI
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5">
            <p className="text-[10px] tracking-wider text-[var(--ink-muted)] uppercase">
              {lang === 'vi' ? 'Kiểm định & Riêng tư' : 'QA & Privacy'}
            </p>
            <p className="mt-0.5 font-semibold text-[var(--ink-secondary)]">
              765 FSM · 100% Client-Side
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
