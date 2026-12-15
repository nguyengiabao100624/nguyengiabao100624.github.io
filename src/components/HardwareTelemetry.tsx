import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useInView } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import type { Lang } from '@/data/portfolioData'
import LiquidGlassCard from './LiquidGlassCard'
import { Beacon, Segments } from './StudioControls'

function readCssToken(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

/* ==========================================================================
   1. Shcare Live 60fps Heart-Sound PCG Oscilloscope (Theme-Adaptive Dark & Light)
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

      currentNoiseRef.current +=
        (targetNoiseRef.current - currentNoiseRef.current) * Math.min(1, dt * 8)
      if (!reduced) {
        phase += dt * 0.65
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth || 360
      const height = canvas.clientHeight || 116
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
      }

      const gridColor = readCssToken('--wave-grid', 'rgba(148, 163, 184, 0.09)')
      const waveStroke = readCssToken('--wave-stroke', '#60a5fa')
      const waveGlow = readCssToken('--wave-glow', 'rgba(96, 165, 250, 0.38)')
      const waveRaw = readCssToken('--wave-raw', '#94a3b8')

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

      const isMostlyFiltered = currentNoiseRef.current < 0.45
      const strokeColor = isMostlyFiltered ? waveStroke : waveRaw
      const glowColor = isMostlyFiltered ? waveGlow : 'rgba(148, 163, 184, 0.22)'
      const cyclesVisible = 2.5
      const amp = height * 0.39

      ctx.beginPath()
      for (let x = 0; x <= width; x += 1.5) {
        const t = (x / width) * cyclesVisible + phase
        const y = midY - samplePcg(t, currentNoiseRef.current) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = glowColor
      ctx.lineWidth = 5.5
      ctx.lineJoin = 'round'
      ctx.stroke()

      ctx.strokeStyle = strokeColor
      ctx.lineWidth = 2.0
      ctx.stroke()

      const headT = cyclesVisible + phase
      const headY = midY - samplePcg(headT, currentNoiseRef.current) * amp
      ctx.beginPath()
      ctx.arc(width - 4, headY, 3.2, 0, Math.PI * 2)
      ctx.fillStyle = strokeColor
      ctx.fill()

      ctx.restore()
      if (!reduced) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    // Re-render once on theme toggle when reduced-motion is enabled
    const observer = new MutationObserver(() => {
      if (reduced) draw(performance.now())
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    if (reduced) {
      currentNoiseRef.current = targetNoiseRef.current
      draw(performance.now())
    } else {
      rafId = window.requestAnimationFrame(draw)
    }
    return () => {
      observer.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [mode])

  return (
    <LiquidGlassCard className="rounded-[24px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Beacon pulse />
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

      <div className="mt-3.5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] px-2 py-2">
        <canvas
          ref={canvasRef}
          className="block h-[112px] w-full"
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
          {lang === 'vi' ? 'Dạng sóng minh họa lọc DSP' : 'Illustrative DSP waveform'}
        </span>
        <span className="font-mono font-semibold tabular-nums text-[var(--accent-text)]">
          {mode === 'filtered' ? 'Bandpass ON' : 'RAW I2S'}
        </span>
      </div>
    </LiquidGlassCard>
  )
}

/* ==========================================================================
   2. Healthy365 Micro-Monitor (Theme-Adaptive PPG Trace + 4 Truthful Sensors + TinyML Fall Toggle)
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
      const height = canvas.clientHeight || 112
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
      }

      const gridColor = readCssToken('--wave-grid', 'rgba(148, 163, 184, 0.09)')
      const color = fallAlert
        ? readCssToken('--wave-alert', '#f59e0b')
        : readCssToken('--wave-stroke', '#60a5fa')
      const glow = fallAlert
        ? readCssToken('--wave-alert-glow', 'rgba(245, 158, 11, 0.30)')
        : readCssToken('--wave-glow', 'rgba(96, 165, 250, 0.32)')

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

      ctx.beginPath()
      for (let x = 0; x <= width; x += 1.5) {
        const y = midY - samplePpg((x / width) * cycles + phase, fallAlert) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = glow
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      ctx.stroke()

      ctx.strokeStyle = color
      ctx.lineWidth = 1.9
      ctx.stroke()

      ctx.restore()
      if (!reduced) rafId = window.requestAnimationFrame(draw)
    }

    const observer = new MutationObserver(() => {
      if (reduced) draw(performance.now())
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })

    if (reduced) draw(performance.now())
    else rafId = window.requestAnimationFrame(draw)

    return () => {
      observer.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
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
    <div className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex size-2 rounded-full ${
              fallAlert
                ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.75)]'
                : 'bg-[var(--telemetry-emerald)] shadow-[0_0_10px_var(--telemetry-emerald)]'
            }`}
          />
          <span
            aria-live="polite"
            className="font-mono text-xs font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums"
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
          onClick={() => setFallAlert((prev) => !prev)}
          className={`min-h-8 rounded-full border px-3.5 py-1 text-xs font-semibold transition active:scale-[0.97] ${
            fallAlert
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300'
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

      <div className="mt-3.5 grid items-stretch gap-3 sm:grid-cols-[1.15fr_1fr]">
        <div className="flex items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] px-2 py-2">
          <canvas ref={canvasRef} className="block h-[108px] w-full" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {sensors.map((sensor) => {
            const isAlertSensor = fallAlert && sensor.name === 'MPU6050'
            return (
              <div
                key={sensor.name}
                className={`flex flex-col justify-center rounded-xl border px-2.5 py-2 font-mono transition duration-250 ${
                  isAlertSensor
                    ? 'animate-pulse border-amber-500/70 bg-amber-500/20 text-amber-700 shadow-[0_0_20px_-4px_rgba(245,158,11,0.55)] dark:text-amber-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                }`}
              >
                <p className="text-xs leading-tight font-semibold">{sensor.name}</p>
                <p
                  className={`mt-0.5 text-[11px] leading-snug ${
                    isAlertSensor
                      ? 'text-amber-700/90 dark:text-amber-200/90'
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
   3. AI Maze Solver 5x5 Recursive-Backtracker Maze + Real BFS Shortest-Path
   ========================================================================== */
type Cell = [number, number]
type WallSegment = readonly [number, number, number, number]

const INITIAL_MAZE_WALLS: readonly WallSegment[] = [
  [1, 0, 1, 2],
  [0, 3, 2, 3],
  [2, 1, 4, 1],
  [3, 2, 3, 4],
  [4, 1, 4, 3],
  [2, 4, 4, 4],
]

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
    const path = queue.shift()!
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
      if (visited.has(key) || isStepBlocked(x, y, nx, ny, walls)) continue
      visited.add(key)
      queue.push([...path, [nx, ny]])
    }
  }
  return null
}

function generateSolvableMaze(seedIndex: number): { walls: WallSegment[]; path: Cell[] } {
  if (seedIndex === 0) {
    return {
      walls: [...INITIAL_MAZE_WALLS],
      path: findMazePath(INITIAL_MAZE_WALLS) ?? [[0, 0]],
    }
  }

  // Recursive-backtracker 5x5 perfect maze generator for authentic varied replay every click
  const N = 5
  const visited = Array.from({ length: N }, () => Array(N).fill(false))
  const vWalls = Array.from({ length: N }, () => Array(N - 1).fill(true)) // vertical walls between x and x+1
  const hWalls = Array.from({ length: N - 1 }, () => Array(N).fill(true)) // horizontal walls between y and y+1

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

  return {
    walls,
    path: findMazePath(walls) ?? [[0, 0]],
  }
}

export function MazeSolverMicroGrid({ lang }: { lang: Lang }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const inView = useInView(containerRef, { once: true, amount: 0.35 })
  const [stepIndex, setStepIndex] = useState(1)
  const [runId, setRunId] = useState(0)

  const { walls, path } = useMemo(() => generateSolvableMaze(runId), [runId])

  useEffect(() => {
    if (!inView && runId === 0) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStepIndex(path.length)
      return
    }
    setStepIndex(1)
    const interval = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= path.length) {
          window.clearInterval(interval)
          return prev
        }
        return prev + 1
      })
    }, 115)
    return () => window.clearInterval(interval)
  }, [runId, inView, path.length])

  const visibleCells = path.slice(0, stepIndex)
  const pathD = visibleCells
    .map(([col, row], i) => `${i === 0 ? 'M' : 'L'} ${col * 28 + 14} ${row * 28 + 14}`)
    .join(' ')
  const head = visibleCells[visibleCells.length - 1] ?? [0, 0]

  return (
    <div ref={containerRef} className="liquid-glass-recessed rounded-2xl p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tracking-wider text-[var(--ink-primary)] uppercase tabular-nums">
          {lang === 'vi' ? '16 robot · GA + RNN' : '16 robots · GA + RNN'}
        </span>
        <button
          type="button"
          onClick={() => setRunId((n) => n + 1)}
          className="btn-liquid-glass inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[var(--ink-primary)] transition active:scale-[0.97]"
          aria-label={lang === 'vi' ? 'Chạy lại mê cung BFS mới' : 'Replay randomized BFS maze'}
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
          {lang === 'vi' ? 'Chạy lại' : 'Replay'}
        </button>
      </div>

      <div className="mt-3.5 flex flex-col items-start gap-3.5 sm:flex-row sm:items-center">
        <div className="shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--wave-bg)] p-1.5">
          <svg
            viewBox="0 0 140 140"
            className="h-[118px] w-[118px] overflow-visible"
            role="img"
            aria-label={
              lang === 'vi'
                ? 'Mê cung minh họa 5 × 5 với đường đi ngắn nhất do BFS tìm được'
                : 'Illustrative 5 × 5 maze with the shortest route found by BFS'
            }
          >
            {[28, 56, 84, 112].map((pos) => (
              <g key={pos} stroke="var(--maze-grid)" strokeWidth="1">
                <line x1={pos} y1="0" x2={pos} y2="140" />
                <line x1="0" y1={pos} x2="140" y2={pos} />
              </g>
            ))}
            <g stroke="var(--maze-wall)" strokeWidth="2.3" strokeLinecap="round">
              {walls.map(([x1, y1, x2, y2], idx) => (
                <line
                  key={`${runId}-${idx}`}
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
                  stroke="var(--wave-glow)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke="var(--wave-stroke)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            <circle cx="14" cy="14" r="3.8" fill="var(--ink-muted)" />
            <circle cx="126" cy="126" r="4.6" fill="var(--telemetry-emerald)" />
            <motion.circle
              animate={{ cx: head[0] * 28 + 14, cy: head[1] * 28 + 14 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              r="5"
              fill="var(--wave-stroke)"
            />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-2 font-mono text-xs">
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
