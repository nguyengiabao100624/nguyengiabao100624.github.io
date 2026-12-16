import { useEffect, useRef, useState } from 'react'
import type { Lang } from '@/data/portfolioData'

function resolveAssetUrl(path?: string): string | undefined {
  if (!path) return undefined
  if (/^(https?:|data:|blob:)/.test(path)) return path
  const base = import.meta.env.BASE_URL || '/'
  return path.startsWith('/') ? `${base}${path.slice(1)}` : `${base}${path}`
}

interface HardwareImageProps {
  src: string
  fallbackSrc?: string
  filename?: string
  alt: string
  lang: Lang
  specTag?: string
  variant?: 'avatar' | 'hardware' | 'ui' | 'field' | 'schematic'
  lightPaperBackdrop?: boolean
  className?: string
  imgClassName?: string
  eager?: boolean
  compact?: boolean
}

function StudioPlate({
  filename = '',
  alt,
  specTag,
  variant,
  lightPaperBackdrop,
  compact,
}: {
  filename?: string
  alt: string
  specTag?: string
  variant: NonNullable<HardwareImageProps['variant']>
  lightPaperBackdrop?: boolean
  compact?: boolean
}) {
  if (lightPaperBackdrop || variant === 'schematic') {
    const isIrrigation = filename.includes('irrigation')
    const isBlockDiagram = filename.includes('block-diagram')
    const isCad = filename.includes('cad-dimensions')

    const heading = isBlockDiagram
      ? 'ESP32-S3 HARDWARE BLOCK DIAGRAM'
      : isCad
        ? 'PCB MECHANICAL CAD · 70.05 × 102.05 mm'
        : isIrrigation
          ? 'CAD · NAVISMOD NM03 & PLC XINJE'
          : 'CAD · PLC GT-070-30MT-G · X0 & RS485'

    return (
      <div
        className={`schematic-paper relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
          compact ? 'p-1.5' : 'p-4'
        }`}
        role="img"
        aria-label={alt}
      >
        {!compact && (
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 font-mono text-[10px] font-semibold tracking-wider text-slate-600 uppercase">
            <span className="truncate text-slate-900">{heading}</span>
            <span className="shrink-0 text-slate-500">REV 1.0</span>
          </div>
        )}

        <svg viewBox="0 0 360 176" className="my-auto h-auto w-full">
          {isCad ? (
            <g>
              <rect
                x="62"
                y="24"
                width="236"
                height="122"
                rx="8"
                fill="#ffffff"
                stroke="#0f2942"
                strokeWidth="1.6"
              />
              {[
                [76, 38],
                [284, 38],
                [76, 132],
                [284, 132],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="4.5" fill="none" stroke="#0369a1" strokeWidth="1.4" />
              ))}
              <line x1="62" y1="12" x2="298" y2="12" stroke="#475569" strokeWidth="1" />
              <text x="180" y="9" textAnchor="middle" fill="#0f2942" fontSize="9" fontWeight="600" fontFamily="var(--font-mono)">
                102.05 mm
              </text>
              <line x1="312" y1="24" x2="312" y2="146" stroke="#475569" strokeWidth="1" />
              <text
                x="325"
                y="88"
                textAnchor="middle"
                fill="#0f2942"
                fontSize="9"
                fontWeight="600"
                fontFamily="var(--font-mono)"
                transform="rotate(90 325 88)"
              >
                70.05 mm
              </text>
              <rect x="96" y="48" width="76" height="58" rx="4" fill="#f1f5f9" stroke="#0f2942" strokeWidth="1.2" />
              <text x="134" y="80" textAnchor="middle" fill="#0f2942" fontSize="8.5" fontWeight="600" fontFamily="var(--font-mono)">
                ESP32-S3
              </text>
              <rect x="192" y="48" width="74" height="24" rx="3" fill="#f1f5f9" stroke="#64748b" strokeWidth="1" />
              <text x="229" y="63" textAnchor="middle" fill="#334155" fontSize="7.5" fontFamily="var(--font-mono)">
                IP2312 · INA226
              </text>
              <rect x="192" y="82" width="74" height="24" rx="3" fill="#f1f5f9" stroke="#64748b" strokeWidth="1" />
              <text x="229" y="97" textAnchor="middle" fill="#334155" fontSize="7.5" fontFamily="var(--font-mono)">
                XL63070 · I2S
              </text>
            </g>
          ) : (
            <g>
              <rect x="16" y="20" width="114" height="134" rx="6" fill="#ffffff" stroke="#0f2942" strokeWidth="1.4" />
              <text x="26" y="39" fill="#0f2942" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'I2S MEMS + PWR' : isIrrigation ? 'NAVISMOD NM03' : 'FLOW SENSOR'}
              </text>
              <line x1="26" y1="50" x2="120" y2="50" stroke="#e2e8f0" strokeWidth="1" />
              <text x="26" y="74" fill="#1e293b" fontSize="8" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'MSM261S4030H0' : isIrrigation ? 'DO1 → VALVE 1' : 'PULSE → PLC X0'}
              </text>
              <text x="26" y="102" fill="#1e293b" fontSize="8" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'IP2312 / INA226' : isIrrigation ? 'RS485 A+ / B-' : 'RS485 A+ / B-'}
              </text>
              <text x="26" y="130" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'XL63070 · 3.3V' : '24VDC / COM'}
              </text>

              <path d="M130 71 H218" stroke="#059669" strokeWidth="1.5" />
              <path d="M130 99 H218" stroke="#0369a1" strokeWidth="1.4" strokeDasharray="4 2" />
              <path d="M130 127 H218" stroke="#64748b" strokeWidth="1.2" />

              <rect x="218" y="20" width="126" height="134" rx="6" fill="#ffffff" stroke="#0f2942" strokeWidth="1.5" />
              <text x="228" y="39" fill="#0f2942" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'ESP32-S3-N16R8' : 'PLC XINJE'}
              </text>
              <line x1="228" y1="50" x2="334" y2="50" stroke="#e2e8f0" strokeWidth="1" />
              <text x="228" y="74" fill="#1e293b" fontSize="8" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'I2S 16 kHz DMA' : isIrrigation ? 'X0..X3 SENSORS' : 'GT-070-30MT-G'}
              </text>
              <text x="228" y="102" fill="#1e293b" fontSize="8" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'SPI LCD 480×320' : isIrrigation ? 'Y0..Y3 RELAYS' : 'PORT2 MODBUS'}
              </text>
              <text x="228" y="130" fill="#475569" fontSize="8" fontFamily="var(--font-mono)">
                {isBlockDiagram ? 'microSD WAV + WiFi' : 'NAVIS SMART IND.'}
              </text>
            </g>
          )}
        </svg>

        {!compact && (
          <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 font-mono text-[10px] text-slate-500">
            <span className="truncate">/images/{filename}</span>
            <span className="shrink-0">CAD PAPER</span>
          </div>
        )}
      </div>
    )
  }

  if (variant === 'avatar') {
    return (
      <div
        className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-slate-800/50 via-slate-900/75 to-slate-950 p-6 text-center select-none"
        role="img"
        aria-label={alt}
      >
        <div
          className="pointer-events-none absolute -top-12 h-52 w-52 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(125,211,252,0.18), transparent 70%)' }}
        />
        <svg viewBox="0 0 220 240" className="h-48 w-48 opacity-90">
          <circle cx="110" cy="90" r="44" fill="rgba(148,163,184,0.12)" stroke="rgba(226,232,240,0.32)" strokeWidth="1.4" />
          <path
            d="M44 214 C48 168, 76 148, 110 148 C144 148, 172 168, 176 214"
            fill="rgba(148,163,184,0.1)"
            stroke="rgba(226,232,240,0.28)"
            strokeWidth="1.4"
          />
          <text
            x="110"
            y="98"
            textAnchor="middle"
            fill="#f1f5f9"
            fontSize="24"
            fontWeight="700"
            fontFamily="var(--font-sans)"
          >
            GB
          </text>
        </svg>
        <code className="mt-1 rounded-full border border-white/15 bg-slate-950/60 px-3 py-1 font-mono text-[11px] text-slate-300">
          /images/avatar.webp
        </code>
      </div>
    )
  }

  const isPcb = filename.includes('pcb')
  const isAndroid = filename.includes('android')
  const isLcdOrHmi = filename.includes('lcd') || filename.includes('hmi')
  const isBitline = filename.includes('bitline')
  const isXeOmPtb = filename.includes('xeomptb')

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0e1624] via-[#0b121f] to-[#070b12] text-slate-200 select-none ${
        compact ? 'p-2' : 'p-4 sm:p-5'
      }`}
      role="img"
      aria-label={alt}
    >
      {!compact && (
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          <span className="truncate text-sky-300/90">{specTag || 'HARDWARE ARTIFACT'}</span>
          <span className="shrink-0 text-emerald-400">READY</span>
        </div>
      )}

      <svg viewBox="0 0 360 170" className="my-auto h-auto w-full">
        {isBitline ? (
          <g>
            <rect
              x="26"
              y="14"
              width="308"
              height="142"
              rx="10"
              fill="rgba(11, 18, 31, 0.88)"
              stroke="rgba(56, 189, 248, 0.34)"
              strokeWidth="1.2"
            />
            {/* -0.30 dBTP True-Peak ceiling guide */}
            <line
              x1="40"
              y1="38"
              x2="282"
              y2="38"
              stroke="rgba(52, 211, 153, 0.45)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x="42"
              y="32"
              fill="#34d399"
              fontSize="7.5"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              HI-RES FFT 0-48 kHz · KAISER-SINC 384-TAP · -0.30 dBTP
            </text>
            {/* 0-48 kHz spectrum bars (sapphire audible band -> emerald ultrasonic Hi-Res band) */}
            {[
              74, 78, 72, 68, 63, 66, 59, 55, 52, 48, 44, 41, 37, 34, 30, 26, 23, 19, 15, 11,
            ].map((h, i) => {
              const bx = 42 + i * 12
              const by = 118 - h
              const isUltrasonic = i >= 10
              return (
                <rect
                  key={i}
                  x={bx}
                  y={by}
                  width="8"
                  height={h}
                  rx="1.8"
                  fill={isUltrasonic ? 'rgba(52, 211, 153, 0.78)' : 'rgba(56, 189, 248, 0.82)'}
                />
              )
            })}
            <text x="42" y="129" fill="#94a3b8" fontSize="7" fontFamily="var(--font-mono)">
              0k
            </text>
            <text x="154" y="129" fill="#7dd3fc" fontSize="7" fontFamily="var(--font-mono)">
              20k
            </text>
            <text x="234" y="129" fill="#34d399" fontSize="7" fontFamily="var(--font-mono)">
              36.8k
            </text>
            <text x="268" y="129" fill="#64748b" fontSize="7" fontFamily="var(--font-mono)">
              48k
            </text>
            {/* Dual True-Peak L/R meters */}
            <rect
              x="294"
              y="36"
              width="10"
              height="82"
              rx="2"
              fill="rgba(15, 23, 42, 0.9)"
              stroke="rgba(148, 163, 184, 0.28)"
            />
            <rect x="296" y="48" width="6" height="68" rx="1.2" fill="#38bdf8" />
            <line x1="294" y1="43" x2="304" y2="43" stroke="#34d399" strokeWidth="1.4" />
            <rect
              x="310"
              y="36"
              width="10"
              height="82"
              rx="2"
              fill="rgba(15, 23, 42, 0.9)"
              stroke="rgba(148, 163, 184, 0.28)"
            />
            <rect x="312" y="51" width="6" height="65" rx="1.2" fill="#34d399" />
            <line x1="310" y1="45" x2="320" y2="45" stroke="#34d399" strokeWidth="1.4" />
            <text
              x="42"
              y="146"
              fill="#e2e8f0"
              fontSize="8.2"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              BITLINE · WASAPI EXCLUSIVE 96 kHz / 24-bit
            </text>
          </g>
        ) : isXeOmPtb ? (
          <g>
            <rect
              x="26"
              y="14"
              width="308"
              height="142"
              rx="10"
              fill="rgba(11, 18, 31, 0.88)"
              stroke="rgba(56, 189, 248, 0.34)"
              strokeWidth="1.2"
            />
            {/* Optical viewfinder corner brackets */}
            <path
              d="M42 40 V28 H54 M254 28 H266 V40 M42 114 V126 H54 M254 126 H266 V114"
              fill="none"
              stroke="rgba(125, 211, 252, 0.72)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Kawase LUT vertical split-wipe zone */}
            <rect
              x="154"
              y="26"
              width="114"
              height="102"
              rx="4"
              fill="rgba(251, 191, 36, 0.08)"
            />
            <line
              x1="154"
              y1="26"
              x2="154"
              y2="128"
              stroke="rgba(251, 191, 36, 0.62)"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            {/* 478-landmark triangulated face mesh */}
            <polygon
              points="154,36 122,52 116,82 130,110 154,120 178,110 192,82 186,52"
              fill="rgba(56, 189, 248, 0.08)"
              stroke="rgba(56, 189, 248, 0.48)"
              strokeWidth="1.1"
            />
            <path
              d="M122 52 L154 74 L186 52 M116 82 L154 74 L192 82 M130 110 L154 96 L178 110 M154 36 V120"
              fill="none"
              stroke="rgba(125, 211, 252, 0.35)"
              strokeWidth="0.95"
            />
            {/* Tilted inter-ocular atan2 roll axis + Y2K AR visor */}
            <line
              x1="126"
              y1="66"
              x2="182"
              y2="62"
              stroke="#34d399"
              strokeWidth="1.4"
            />
            <rect
              x="124"
              y="58"
              width="24"
              height="13"
              rx="4"
              fill="rgba(125, 211, 252, 0.16)"
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <rect
              x="160"
              y="56"
              width="24"
              height="13"
              rx="4"
              fill="rgba(125, 211, 252, 0.16)"
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            {[
              [154, 36],
              [136, 64],
              [172, 62],
              [154, 78],
              [154, 120],
            ].map(([px, py], i) => (
              <circle key={i} cx={px} cy={py} r="2.2" fill="#34d399" />
            ))}
            {/* Mini 4-Cut 300 DPI strip preview on right */}
            {[30, 54, 78, 102].map((sy, idx) => (
              <rect
                key={idx}
                x="284"
                y={sy}
                width="34"
                height="20"
                rx="2.5"
                fill="rgba(30, 41, 59, 0.85)"
                stroke="rgba(148, 163, 184, 0.42)"
                strokeWidth="1"
              />
            ))}
            <text
              x="42"
              y="146"
              fill="#e2e8f0"
              fontSize="8.2"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              XE OM PTB · MEDIAPIPE WASM · WEBGL2
            </text>
          </g>
        ) : isPcb ? (
          <g>
            <rect
              x="44"
              y="14"
              width="272"
              height="142"
              rx="10"
              fill="rgba(13, 40, 35, 0.52)"
              stroke="rgba(125, 211, 252, 0.42)"
              strokeWidth="1.4"
            />
            {[
              [58, 28],
              [302, 28],
              [58, 142],
              [302, 142],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="4.5" fill="none" stroke="rgba(226,232,240,0.42)" strokeWidth="1.2" />
            ))}
            <rect x="82" y="40" width="88" height="68" rx="4" fill="rgba(11,17,28,0.92)" stroke="rgba(125,211,252,0.6)" strokeWidth="1.3" />
            <text x="126" y="72" textAnchor="middle" fill="#f1f5f9" fontSize="9.5" fontWeight="600" fontFamily="var(--font-mono)">
              ESP32-S3
            </text>
            <text x="126" y="86" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="var(--font-mono)">
              N16R8 · I2S
            </text>
            <rect x="196" y="40" width="86" height="28" rx="3" fill="rgba(11,17,28,0.85)" stroke="rgba(148,163,184,0.4)" />
            <text x="239" y="58" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="var(--font-mono)">
              INA226 · IP2312
            </text>
            <rect x="196" y="78" width="86" height="28" rx="3" fill="rgba(11,17,28,0.85)" stroke="rgba(148,163,184,0.4)" />
            <text x="239" y="96" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontFamily="var(--font-mono)">
              XL63070 · MEMS
            </text>
            <path d="M170 54 H196 M170 92 H196 M126 108 V130 H260 V106" stroke="rgba(56,189,248,0.48)" strokeWidth="1.3" fill="none" />
            <text x="180" y="148" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="var(--font-mono)">
              70.05 × 102.05 mm · Y11 1-LAYER KICAD PCB
            </text>
          </g>
        ) : isAndroid ? (
          <g>
            <rect x="28" y="18" width="304" height="134" rx="10" fill="rgba(15,23,39,0.78)" stroke="rgba(125,211,252,0.3)" strokeWidth="1.2" />
            <path
              d="M44 90 H78 L86 50 L93 124 L101 64 L108 90 H142 L148 68 L154 112 L160 90 H204 L212 46 L219 126 L227 62 L234 90 H268 L274 70 L280 110 L286 90 H316"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <text x="86" y="40" fill="#7dd3fc" fontSize="8.5" fontFamily="var(--font-mono)">
              S1
            </text>
            <text x="148" y="56" fill="#94a3b8" fontSize="8.5" fontFamily="var(--font-mono)">
              S2
            </text>
            <text x="46" y="138" fill="#cbd5e1" fontSize="8.5" fontFamily="var(--font-mono)">
              KOTLIN · JETPACK COMPOSE · SHCARE AI
            </text>
          </g>
        ) : isLcdOrHmi ? (
          <g>
            <rect x="34" y="16" width="292" height="138" rx="10" fill="rgba(15,23,39,0.84)" stroke="rgba(148,163,184,0.34)" strokeWidth="1.2" />
            <rect x="50" y="32" width="124" height="50" rx="6" fill="rgba(56,189,248,0.1)" stroke="rgba(56,189,248,0.28)" />
            <rect x="186" y="32" width="124" height="50" rx="6" fill="rgba(16,185,129,0.09)" stroke="rgba(16,185,129,0.28)" />
            <rect x="50" y="92" width="260" height="46" rx="6" fill="rgba(30,41,59,0.55)" stroke="rgba(148,163,184,0.18)" />
            <text x="62" y="54" fill="#7dd3fc" fontSize="9.5" fontWeight="600" fontFamily="var(--font-mono)">
              {filename.includes('hmi') ? '54 m³/h FLOW' : 'LCD 480×320'}
            </text>
            <text x="62" y="70" fill="#94a3b8" fontSize="8" fontFamily="var(--font-mono)">
              {filename.includes('hmi') ? 'RO PLANT HMI' : 'TOUCH INTERFACE'}
            </text>
            <text x="198" y="54" fill="#34d399" fontSize="9.5" fontWeight="600" fontFamily="var(--font-mono)">
              {filename.includes('hmi') ? 'EC 0.183 · pH 8.47' : 'microSD WAV'}
            </text>
            <text x="198" y="70" fill="#94a3b8" fontSize="8" fontFamily="var(--font-mono)">
              {filename.includes('hmi') ? 'LIVE TELEMETRY' : 'ESP32-S3 UI'}
            </text>
            <text x="62" y="120" fill="#cbd5e1" fontSize="8.5" fontFamily="var(--font-mono)">
              {filename.includes('hmi')
                ? 'NAVIS SMART INDUSTRY · WATER TREATMENT'
                : '4 ON-DEVICE TOUCH SCREENS · 16 kHz I2S'}
            </text>
          </g>
        ) : (
          <g>
            <rect x="34" y="18" width="292" height="134" rx="10" fill="rgba(15,23,39,0.75)" stroke="rgba(148,163,184,0.3)" strokeWidth="1.2" />
            <circle cx="122" cy="85" r="36" fill="rgba(56,189,248,0.08)" stroke="rgba(125,211,252,0.45)" strokeWidth="1.4" />
            <circle cx="122" cy="85" r="16" fill="rgba(56,189,248,0.16)" stroke="rgba(125,211,252,0.65)" strokeWidth="1.2" />
            <path d="M158 85 H206" stroke="rgba(125,211,252,0.5)" strokeWidth="1.5" strokeDasharray="3 3" />
            <rect x="206" y="52" width="96" height="66" rx="6" fill="rgba(30,41,59,0.72)" stroke="rgba(148,163,184,0.35)" />
            <text x="254" y="82" textAnchor="middle" fill="#f1f5f9" fontSize="9" fontWeight="600" fontFamily="var(--font-mono)">
              {variant === 'field' ? '24VDC · PLC' : 'SHCARE UNIT'}
            </text>
            <text x="254" y="98" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="var(--font-mono)">
              {variant === 'field' ? 'DAI VIET IOT' : '16 kHz I2S'}
            </text>
          </g>
        )}
      </svg>

      {!compact && filename && (
        <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[11px] text-slate-400">
          <span className="truncate">{alt}</span>
          <code className="shrink-0 text-slate-300">/images/{filename}</code>
        </div>
      )}
    </div>
  )
}

export default function HardwareImage({
  src,
  fallbackSrc,
  filename,
  alt,
  lang: _lang,
  specTag,
  variant = 'hardware',
  lightPaperBackdrop = false,
  className = '',
  imgClassName = 'object-cover',
  eager = false,
  compact = false,
}: HardwareImageProps) {
  const resolvedSrc = resolveAssetUrl(src) ?? src
  const resolvedFallback = resolveAssetUrl(fallbackSrc)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [activeSrc, setActiveSrc] = useState(resolvedSrc)
  const [triedFallback, setTriedFallback] = useState(false)
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setActiveSrc(resolvedSrc)
    setTriedFallback(false)
    setFailed(false)
    const el = imgRef.current
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true)
    } else {
      setLoaded(false)
    }
  }, [resolvedSrc])

  if (failed) {
    return (
      <div className={`relative h-full w-full overflow-hidden ${className}`}>
        <StudioPlate
          filename={filename}
          alt={alt}
          specTag={specTag}
          variant={variant}
          lightPaperBackdrop={lightPaperBackdrop}
          compact={compact}
        />
      </div>
    )
  }

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        lightPaperBackdrop ? 'schematic-paper p-2' : 'bg-[#0b0e14]'
      } ${className}`}
    >
      {!loaded && (
        <div
          className={`absolute inset-0 animate-pulse ${
            lightPaperBackdrop ? 'bg-slate-200/75' : 'bg-slate-800/40'
          }`}
          aria-hidden="true"
        />
      )}
      <img
        ref={imgRef}
        src={activeSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (!triedFallback && resolvedFallback && resolvedFallback !== activeSrc) {
            setTriedFallback(true)
            setActiveSrc(resolvedFallback)
          } else {
            setFailed(true)
          }
        }}
        className={`h-full w-full transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${
          lightPaperBackdrop ? 'object-contain' : imgClassName
        }`}
      />
    </div>
  )
}
