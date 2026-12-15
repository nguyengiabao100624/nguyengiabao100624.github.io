import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import type { Lang } from '@/data/portfolioData'
import { Segments } from './StudioControls'

/* ==========================================================================
   1. Shcare Live 60fps Heart-Sound PCG Oscilloscope (Raw <-> Filtered 16 kHz DSP)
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const targetNoiseRef = useRef(0)
  const currentNoiseRef = useRef(0)

  useEffect(() => {
    targetNoiseRef.current = mode === 'raw' ? 1 : 0
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let rafId = 0
    let phase = 0
    let lastTime = performance.now()

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      currentNoiseRef.current += (targetNoiseRef.current - currentNoiseRef.current) * Math.min(1, dt * 8)
      if (!reduced) {
        phase += dt * 0.65
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth || 360
      const height = canvas.clientHeight || 88
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)'
      ctx.lineWidth = 1
      const midY = height * 0.5
      ctx.beginPath()
      ctx.moveTo(0, midY)
      ctx.lineTo(width, midY)
      for (let gx = width / 6; gx < width; gx += width / 6) {
        ctx.moveTo(gx, 0)
        ctx.lineTo(gx, height)
      }
      ctx.stroke()

      const isMostlyFiltered = currentNoiseRef.current < 0.45
      const strokeColor = isMostlyFiltered ? '#3b82f6' : '#94a3b8'
      const glowColor = isMostlyFiltered ? 'rgba(59, 130, 246, 0.35)' : 'rgba(148, 163, 184, 0.18)'
      const cyclesVisible = 2.6
      const amp = height * 0.38

      ctx.beginPath()
      for (let x = 0; x <= width; x += 1.5) {
        const t = (x / width) * cyclesVisible + phase
        const y = midY - samplePcg(t, currentNoiseRef.current) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = glowColor
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      ctx.stroke()

      ctx.strokeStyle = strokeColor
      ctx.lineWidth = 1.9
      ctx.stroke()

      const headT = cyclesVisible + phase
      const headY = midY - samplePcg(headT, currentNoiseRef.current) * amp
      ctx.beginPath()
      ctx.arc(width - 4, headY, 3, 0, Math.PI * 2)
      ctx.fillStyle = isMostlyFiltered ? '#60a5fa' : '#cbd5e1'
      ctx.fill()

      ctx.restore()
      if (!reduced) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    if (reduced) {
      currentNoiseRef.current = targetNoiseRef.current
      draw(performance.now())
    } else {
      rafId = window.requestAnimationFrame(draw)
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [mode])

  return (
    <div className="precision-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-2 rounded-full bg-[var(--telemetry-emerald)]" />
          <span className="font-mono text-xs font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums">
            PCG · 16 kHz I2S
          </span>
        </div>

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

      <div className="mt-3.5 overflow-hidden rounded-xl border border-white/10 bg-[#070a0f] px-2 py-1.5">
        <canvas
          ref={canvasRef}
          className="block h-[84px] w-full"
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
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
        <span>
          {mode === 'filtered' ? 'S1 / S2 · ' : ''}
          {lang === 'vi' ? 'Dạng sóng minh họa DSP' : 'Illustrative DSP waveform'}
        </span>
        <span className="font-mono tabular-nums text-[var(--accent-text)]">
          {mode === 'filtered' ? 'Bandpass ON' : 'RAW I2S'}
        </span>
      </div>
    </div>
  )
}

/* ==========================================================================
   2. Healthy365 Micro-Monitor (60fps Live PPG Trace + 4 Sensors + TinyML Fall Toggle)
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let rafId = 0
    let phase = 0
    let lastTime = performance.now()

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      if (!reduced) phase += dt * 0.85

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth || 260
      const height = canvas.clientHeight || 58
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      const midY = height * 0.56
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, midY)
      ctx.lineTo(width, midY)
      ctx.stroke()

      const color = fallAlert ? '#f59e0b' : '#3b82f6'
      const glow = fallAlert ? 'rgba(245, 158, 11, 0.30)' : 'rgba(59, 130, 246, 0.28)'
      const cycles = 3.2
      const amp = height * 0.42

      ctx.beginPath()
      for (let x = 0; x <= width; x += 1.5) {
        const y = midY - samplePpg((x / width) * cycles + phase, fallAlert) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = glow
      ctx.lineWidth = 4.5
      ctx.lineJoin = 'round'
      ctx.stroke()

      ctx.strokeStyle = color
      ctx.lineWidth = 1.8
      ctx.stroke()

      ctx.restore()
      if (!reduced) rafId = window.requestAnimationFrame(draw)
    }

    if (reduced) draw(performance.now())
    else rafId = window.requestAnimationFrame(draw)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [fallAlert])

  const sensors = [
    { name: 'MAX30102', note: 'HR / SpO2' },
    { name: 'MLX90614', note: lang === 'vi' ? 'Nhiệt độ' : 'Temperature' },
    { name: 'GPS', note: lang === 'vi' ? 'Vị trí' : 'Location' },
    { name: 'MPU6050', note: fallAlert ? (lang === 'vi' ? 'Cảnh báo' : 'Alert') : 'TinyML' },
  ]

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b0e14] p-4 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex size-2 rounded-full ${
              fallAlert ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
          />
          <span aria-live="polite" className="font-mono text-xs font-semibold tracking-wider text-slate-200 uppercase tabular-nums">
            {fallAlert
              ? lang === 'vi'
                ? 'TINYML · PHÁT HIỆN TÉ NGÃ'
                : 'TINYML · FALL DETECTED'
              : 'ESP32 · FREERTOS QUEUE'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setFallAlert((prev) => !prev)}
          className={`min-h-9 rounded-full border px-3.5 py-1 text-xs font-semibold transition active:scale-[0.97] ${
            fallAlert
              ? 'border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/20'
              : 'border-white/15 bg-[#161b24] text-slate-100 hover:border-white/30 hover:bg-[#1e2532]'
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

      <div className="mt-3.5 grid items-center gap-3 sm:grid-cols-[1.15fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-white/10 bg-[#06090e] px-2 py-1.5">
          <canvas
            ref={canvasRef}
            className="block h-[58px] w-full"
            aria-hidden="true"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {sensors.map((sensor) => {
            const isAlertSensor = fallAlert && sensor.name === 'MPU6050'
            return (
              <div
                key={sensor.name}
                className={`rounded-lg border px-2.5 py-1.5 font-mono transition ${
                  isAlertSensor
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-[#12161f] text-slate-200'
                }`}
              >
                <p className="text-xs font-semibold leading-tight">{sensor.name}</p>
                <p className="text-[11px] text-slate-400">{sensor.note}</p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ==========================================================================
   3. AI Maze Solver 5x5 BFS Shortest-Path Micro-Grid
   ========================================================================== */
type Cell = [number, number]
const mazeWalls = [
  [1, 0, 1, 2],
  [0, 3, 2, 3],
  [2, 1, 4, 1],
  [3, 2, 3, 4],
  [4, 1, 4, 3],
  [2, 4, 4, 4],
] as const

function findMazePath(): Cell[] {
  const queue: Cell[][] = [[[0, 0]]]
  const visited = new Set(['0,0'])
  for (const path of queue) {
    const [x, y] = path[path.length - 1]
    if (x === 4 && y === 4) return path
    for (const [nx, ny] of [
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx > 4 || ny > 4) continue
      const key = `${nx},${ny}`
      const blocked = mazeWalls.some(([x1, y1, x2, y2]) =>
        nx !== x
          ? x1 === x2 && x1 === Math.max(x, nx) && y >= y1 && y < y2
          : y1 === y2 && y1 === Math.max(y, ny) && x >= x1 && x < x2,
      )
      if (blocked || visited.has(key)) continue
      visited.add(key)
      queue.push([...path, [nx, ny]])
    }
  }
  return [[0, 0]]
}

const MAZE_PATH_CELLS = findMazePath()

export function MazeSolverMicroGrid({ lang }: { lang: Lang }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const inView = useInView(containerRef, { once: true, amount: 0.35 })
  const [stepIndex, setStepIndex] = useState(1)
  const [runId, setRunId] = useState(0)

  useEffect(() => {
    if (!inView && runId === 0) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStepIndex(MAZE_PATH_CELLS.length)
      return
    }
    setStepIndex(1)
    const interval = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= MAZE_PATH_CELLS.length) {
          window.clearInterval(interval)
          return prev
        }
        return prev + 1
      })
    }, 125)
    return () => window.clearInterval(interval)
  }, [runId, inView])

  const visibleCells = MAZE_PATH_CELLS.slice(0, stepIndex)
  const pathD = visibleCells
    .map(([col, row], i) => `${i === 0 ? 'M' : 'L'} ${col * 28 + 14} ${row * 28 + 14}`)
    .join(' ')
  const head = visibleCells[visibleCells.length - 1] ?? [0, 0]

  return (
    <div ref={containerRef} className="rounded-xl border border-white/10 bg-[#0b0e14] p-4 text-slate-100">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tracking-wider text-slate-200 uppercase tabular-nums">
          {lang === 'vi' ? '16 robot · GA + RNN' : '16 robots · GA + RNN'}
        </span>
        <button
          type="button"
          onClick={() => setRunId((n) => n + 1)}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-[#161b24] px-3 py-1 text-xs font-semibold text-slate-100 transition hover:border-white/30 hover:bg-[#1e2532] active:scale-[0.97]"
          aria-label={lang === 'vi' ? 'Chạy lại đường đi BFS' : 'Replay BFS solver path'}
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
          {lang === 'vi' ? 'Chạy lại' : 'Replay'}
        </button>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-4">
        <svg
          viewBox="0 0 140 140"
          className="h-[114px] w-[114px] shrink-0 overflow-visible rounded-lg border border-white/12 bg-[#06090e]"
          role="img"
          aria-label={
            lang === 'vi'
              ? 'Mê cung minh họa 5 × 5 với đường đi ngắn nhất do BFS tìm được'
              : 'Illustrative 5 × 5 maze with the shortest route found by BFS'
          }
        >
          {[28, 56, 84, 112].map((pos) => (
            <g key={pos} stroke="rgba(148,163,184,0.14)" strokeWidth="1">
              <line x1={pos} y1="0" x2={pos} y2="140" />
              <line x1="0" y1={pos} x2="140" y2={pos} />
            </g>
          ))}
          <g stroke="rgba(226,232,240,0.72)" strokeWidth="2.2" strokeLinecap="round">
            {mazeWalls.map(([x1, y1, x2, y2]) => (
              <line
                key={`${x1}-${y1}-${x2}-${y2}`}
                x1={x1 * 28}
                y1={y1 * 28}
                x2={x2 * 28}
                y2={y2 * 28}
              />
            ))}
          </g>
          {pathD && (
            <>
              <path
                d={pathD}
                fill="none"
                stroke="rgba(59, 130, 246, 0.35)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
          <circle cx="14" cy="14" r="4" fill="#94a3b8" />
          <circle cx="126" cy="126" r="4.5" fill="#10b981" />
          <motion.circle
            animate={{ cx: head[0] * 28 + 14, cy: head[1] * 28 + 14 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            r="4.8"
            fill="#60a5fa"
          />
        </svg>

        <div className="min-w-0 flex-1 space-y-2 font-mono text-xs">
          <div className="rounded-lg border border-white/10 bg-[#12161f] px-3 py-2">
            <p className="text-[11px] tracking-wider text-slate-400 uppercase">
              {lang === 'vi' ? 'Mô phỏng' : 'Simulator'}
            </p>
            <p className="mt-0.5 font-semibold text-slate-100">ROS2 · Gazebo</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#12161f] px-3 py-2">
            <p className="text-[11px] tracking-wider text-slate-400 uppercase">
              {lang === 'vi' ? 'Điều hướng' : 'Navigation'}
            </p>
            <p className="mt-0.5 font-semibold text-blue-400">Pure NumPy RNN + BFS</p>
          </div>
        </div>
      </div>
    </div>
  )
}
