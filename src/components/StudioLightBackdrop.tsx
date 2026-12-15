/**
 * GPU-Cached Static Optical Caustic Silk & Ambient Light Backdrop
 * Zero <feGaussianBlur>, zero CSS filter:blur(90px), zero pointermove JS listeners,
 * and zero infinite scale/rotate animations — rasterized once into a single static
 * GPU compositor layer (`contain: strict; transform: translateZ(0)`) so scrolling
 * 16px-18px backdrop-filter Liquid Glass surfaces runs at locked 60/120fps.
 */
export default function StudioLightBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
      aria-hidden="true"
    >
      {/* Pre-softened Pure Radial Caustic Ambient Fields (Dark Mode) */}
      <div
        className="hidden h-full w-full dark:block"
        style={{
          background: [
            'radial-gradient(54% 48% at 88% 10%, rgba(56, 189, 248, 0.22) 0%, rgba(37, 99, 235, 0.10) 46%, transparent 76%)',
            'radial-gradient(52% 46% at 10% 48%, rgba(59, 130, 246, 0.18) 0%, rgba(29, 78, 216, 0.09) 48%, transparent 76%)',
            'radial-gradient(56% 50% at 82% 88%, rgba(125, 211, 252, 0.16) 0%, rgba(30, 64, 175, 0.10) 48%, transparent 78%)',
          ].join(', '),
        }}
      />

      {/* Pre-softened Pure Radial Caustic Ambient Fields (Light Mode) */}
      <div
        className="block h-full w-full dark:hidden"
        style={{
          background: [
            'radial-gradient(56% 48% at 86% 12%, rgba(56, 189, 248, 0.30) 0%, rgba(59, 130, 246, 0.14) 48%, transparent 78%)',
            'radial-gradient(54% 48% at 12% 46%, rgba(59, 130, 246, 0.24) 0%, rgba(99, 102, 241, 0.10) 48%, transparent 78%)',
            'radial-gradient(58% 50% at 82% 88%, rgba(14, 165, 233, 0.22) 0%, rgba(37, 99, 235, 0.12) 50%, transparent 78%)',
          ].join(', '),
        }}
      />

      {/* Sculpted Optical Ribbons — Dark Mode (Filter-free Multi-Stop Feathered Gradients) */}
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 hidden h-full w-full dark:block"
      >
        <defs>
          <linearGradient id="dark-ribbon-1" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.06" />
            <stop offset="28%" stopColor="#2563eb" stopOpacity="0.34" />
            <stop offset="56%" stopColor="#7dd3fc" stopOpacity="0.30" />
            <stop offset="80%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#040812" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-ribbon-2" x1="100%" y1="10%" x2="0%" y2="95%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.08" />
            <stop offset="38%" stopColor="#bae6fd" stopOpacity="0.24" />
            <stop offset="68%" stopColor="#1d4ed8" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#040812" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-spec-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="40%" stopColor="#e0f2fe" stopOpacity="0.48" />
            <stop offset="68%" stopColor="#7dd3fc" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-140 760 C 260 635, 560 280, 960 335 C 1280 380, 1460 200, 1760 60 L 1760 275 C 1420 430, 1220 550, 880 492 C 520 440, 240 785, -140 905 Z"
          fill="url(#dark-ribbon-1)"
        />
        <path
          d="M-120 770 C 270 644, 570 296, 960 348 C 1270 390, 1455 222, 1740 86"
          fill="none"
          stroke="url(#dark-spec-edge)"
          strokeWidth="1.8"
        />

        <path
          d="M-160 220 C 190 390, 520 675, 940 632 C 1260 600, 1460 455, 1760 530 L 1760 725 C 1430 650, 1210 785, 860 800 C 460 818, 170 535, -160 375 Z"
          fill="url(#dark-ribbon-2)"
        />
        <path
          d="M-140 236 C 200 402, 530 688, 940 645 C 1255 612, 1455 472, 1740 546"
          fill="none"
          stroke="url(#dark-spec-edge)"
          strokeWidth="1.5"
          opacity="0.72"
        />
      </svg>

      {/* Sculpted Crystal Sapphire & Aqua Ribbons — Light Mode (Filter-free GPU Cached) */}
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 block h-full w-full dark:hidden"
      >
        <defs>
          <linearGradient id="light-ribbon-1" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.24" />
            <stop offset="32%" stopColor="#2563eb" stopOpacity="0.34" />
            <stop offset="58%" stopColor="#38bdf8" stopOpacity="0.38" />
            <stop offset="82%" stopColor="#6366f1" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#e2ecf9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-ribbon-2" x1="100%" y1="10%" x2="0%" y2="95%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.28" />
            <stop offset="42%" stopColor="#60a5fa" stopOpacity="0.38" />
            <stop offset="72%" stopColor="#2563eb" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#e2ecf9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-ribbon-3" x1="0%" y1="45%" x2="100%" y2="55%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="44%" stopColor="#3b82f6" stopOpacity="0.22" />
            <stop offset="74%" stopColor="#0284c7" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#e2ecf9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-spec-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="68%" stopColor="#2563eb" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-140 760 C 260 635, 560 280, 960 335 C 1280 380, 1460 200, 1760 60 L 1760 275 C 1420 430, 1220 550, 880 492 C 520 440, 240 785, -140 905 Z"
          fill="url(#light-ribbon-1)"
        />
        <path
          d="M-120 770 C 270 644, 570 296, 960 348 C 1270 390, 1455 222, 1740 86"
          fill="none"
          stroke="url(#light-spec-edge)"
          strokeWidth="2.2"
        />

        <path
          d="M-160 220 C 190 390, 520 675, 940 632 C 1260 600, 1460 455, 1760 530 L 1760 725 C 1430 650, 1210 785, 860 800 C 460 818, 170 535, -160 375 Z"
          fill="url(#light-ribbon-2)"
        />
        <path
          d="M-140 236 C 200 402, 530 688, 940 645 C 1255 612, 1455 472, 1740 546"
          fill="none"
          stroke="url(#light-spec-edge)"
          strokeWidth="2"
          opacity="0.85"
        />

        <path
          d="M-140 30 C 260 -30, 620 135, 1040 55 C 1340 0, 1550 95, 1750 35 L 1750 185 C 1510 245, 1320 140, 1020 195 C 620 270, 260 110, -140 175 Z"
          fill="url(#light-ribbon-3)"
        />
      </svg>
    </div>
  )
}
