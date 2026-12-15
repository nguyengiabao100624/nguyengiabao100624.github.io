/**
 * Sculpted Liquid-Glass Silk & Caustic Light Ribbon Backdrop
 * Provides rich optical depth behind every frosted glass panel in both
 * Smoked Obsidian (Dark) and Milky Pearl Dew (Light) themes.
 */
export default function StudioLightBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Ambient soft depth fields */}
      <div
        className="animate-ribbon-a absolute -top-[14%] -right-[10%] h-[58vh] w-[62vw] rounded-full opacity-90 blur-[110px] dark:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(56, 189, 248, 0.24) 0%, rgba(29, 78, 216, 0.16) 44%, transparent 72%)',
        }}
      />
      <div
        className="animate-ribbon-b absolute top-[34%] -left-[14%] h-[52vh] w-[58vw] rounded-full opacity-80 blur-[120px] dark:opacity-90"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(147, 197, 253, 0.22) 0%, rgba(30, 64, 175, 0.14) 48%, transparent 74%)',
        }}
      />
      <div
        className="animate-ribbon-a absolute -bottom-[16%] right-[6%] h-[54vh] w-[60vw] rounded-full opacity-85 blur-[115px] dark:opacity-95"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(125, 211, 252, 0.20) 0%, rgba(15, 45, 92, 0.18) 46%, transparent 74%)',
        }}
      />

      {/* Sculpted Optical Glass Silk Ribbons — Dark Mode */}
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="hidden h-full w-full opacity-90 dark:block"
      >
        <defs>
          <linearGradient id="dark-ribbon-1" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#0f294d" stopOpacity="0.05" />
            <stop offset="32%" stopColor="#1d4ed8" stopOpacity="0.28" />
            <stop offset="58%" stopColor="#7dd3fc" stopOpacity="0.34" />
            <stop offset="80%" stopColor="#1e3a8a" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#09111f" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-ribbon-2" x1="100%" y1="10%" x2="0%" y2="95%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.04" />
            <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.22" />
            <stop offset="68%" stopColor="#1e40af" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#060a11" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dark-spec-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="45%" stopColor="#e0f2fe" stopOpacity="0.52" />
            <stop offset="70%" stopColor="#7dd3fc" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="dark-silk-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <filter id="dark-edge-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        <g className="animate-ribbon-a">
          <path
            d="M-140 760 C 260 640, 560 320, 960 360 C 1280 390, 1460 220, 1760 80 L 1760 290 C 1420 440, 1220 560, 880 510 C 520 460, 240 790, -140 910 Z"
            fill="url(#dark-ribbon-1)"
            filter="url(#dark-silk-blur)"
          />
          <path
            d="M-120 775 C 270 650, 570 335, 960 375 C 1270 405, 1455 240, 1740 105"
            fill="none"
            stroke="url(#dark-spec-edge)"
            strokeWidth="3.5"
            filter="url(#dark-edge-blur)"
          />
        </g>

        <g className="animate-ribbon-b">
          <path
            d="M-160 240 C 190 400, 520 680, 940 640 C 1260 610, 1460 470, 1760 540 L 1760 720 C 1430 650, 1210 780, 860 795 C 460 812, 170 540, -160 385 Z"
            fill="url(#dark-ribbon-2)"
            filter="url(#dark-silk-blur)"
          />
          <path
            d="M-140 255 C 200 412, 530 692, 940 652 C 1255 622, 1455 485, 1740 555"
            fill="none"
            stroke="url(#dark-spec-edge)"
            strokeWidth="2.5"
            opacity="0.7"
            filter="url(#dark-edge-blur)"
          />
        </g>
      </svg>

      {/* Sculpted Milky Pearl Glass Silk Ribbons — Light Mode */}
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full opacity-95 dark:hidden"
      >
        <defs>
          <linearGradient id="light-ribbon-1" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.15" />
            <stop offset="35%" stopColor="#bfdbfe" stopOpacity="0.58" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="82%" stopColor="#cbd5e1" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#f2f5fa" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-ribbon-2" x1="100%" y1="10%" x2="0%" y2="95%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.2" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="72%" stopColor="#bae6fd" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#f2f5fa" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="light-spec-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#93c5fd" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="light-silk-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="20" />
          </filter>
          <filter id="light-edge-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        <g className="animate-ribbon-a">
          <path
            d="M-140 760 C 260 640, 560 320, 960 360 C 1280 390, 1460 220, 1760 80 L 1760 290 C 1420 440, 1220 560, 880 510 C 520 460, 240 790, -140 910 Z"
            fill="url(#light-ribbon-1)"
            filter="url(#light-silk-blur)"
          />
          <path
            d="M-120 775 C 270 650, 570 335, 960 375 C 1270 405, 1455 240, 1740 105"
            fill="none"
            stroke="url(#light-spec-edge)"
            strokeWidth="4"
            filter="url(#light-edge-blur)"
          />
        </g>

        <g className="animate-ribbon-b">
          <path
            d="M-160 240 C 190 400, 520 680, 940 640 C 1260 610, 1460 470, 1760 540 L 1760 720 C 1430 650, 1210 780, 860 795 C 460 812, 170 540, -160 385 Z"
            fill="url(#light-ribbon-2)"
            filter="url(#light-silk-blur)"
          />
          <path
            d="M-140 255 C 200 412, 530 692, 940 652 C 1255 622, 1455 485, 1740 555"
            fill="none"
            stroke="url(#light-spec-edge)"
            strokeWidth="3"
            opacity="0.85"
            filter="url(#light-edge-blur)"
          />
        </g>
      </svg>
    </div>
  )
}
