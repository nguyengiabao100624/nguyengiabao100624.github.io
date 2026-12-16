export type Lang = 'vi' | 'en'

export interface BilingualText {
  vi: string
  en: string
}

export interface GalleryItem {
  id: string
  src: string
  fallbackSrc?: string
  filename: string
  shortLabel: BilingualText
  caption: BilingualText
  specTag?: string
  category?: 'field' | 'schematic' | 'hardware' | 'ui'
  lightPaperBackdrop?: boolean
}

export interface TechBadge {
  name: string
  isBasic?: boolean
}

export type ProjectCategory = 'iot' | 'dsp' | 'ai'

export interface ProjectLink {
  label: BilingualText
  url: string
  kind: 'demo' | 'github' | 'release'
}

export interface ArchitectureStage {
  step: string
  title: BilingualText
  summary: BilingualText
  specs: string[]
}

export interface ProjectCaseStudy {
  problem: BilingualText
  architecture: BilingualText
  whatIBuilt: BilingualText[]
  honestLearnings: BilingualText[]
  modalDiagrams?: GalleryItem[]
}

export interface ProjectItem {
  id: 'shcare' | 'healthy365' | 'maze-solver' | 'bitline' | 'xeomptb'
  category?: ProjectCategory
  isFlagship?: boolean
  title: BilingualText
  subtitle: BilingualText
  badge?: BilingualText
  overview?: BilingualText
  period: BilingualText
  role: BilingualText
  links: ProjectLink[]
  specs: string[]
  highlights: BilingualText[]
  caseStudy: ProjectCaseStudy
  techStack: TechBadge[]
  gallery?: GalleryItem[]
  architectureStages?: ArchitectureStage[]
}

export interface SkillItem {
  label: BilingualText
  isBasic?: boolean
}

export interface SkillCategory {
  id: 'embedded' | 'industrial' | 'mobile-cloud' | 'ai-tools'
  title: BilingualText
  skills: SkillItem[]
}

export interface ActivityItem {
  period: BilingualText
  title: BilingualText
}

export const NAV_SECTIONS = [
  { id: 'profile', label: { vi: 'Giới thiệu', en: 'Profile' } },
  { id: 'projects', label: { vi: 'Dự án', en: 'Projects' } },
  { id: 'internship', label: { vi: 'Thực tập', en: 'Internship' } },
  { id: 'skills', label: { vi: 'Kỹ năng', en: 'Skills' } },
  { id: 'contact', label: { vi: 'Liên hệ', en: 'Contact' } },
] as const

export const PROFILE = {
  monogram: 'GB',
  name: {
    vi: 'Nguyễn Gia Bảo',
    en: 'Nguyen Gia Bao',
  },
  roleSubtitle: {
    vi: 'Kỹ sư Hệ thống Nhúng, Firmware & AIoT',
    en: 'Embedded Systems, Firmware & AIoT Engineer',
  },
  statusGoal: {
    vi: 'Sẵn sàng · Thực tập sinh (có trợ cấp) / Fresher Embedded & IoT',
    en: 'Open to Paid Intern / Fresher · Embedded Systems & IoT',
  },
  coordinates: {
    vi: 'TP.HCM · 10.82°N',
    en: 'HCMC · 10.82°N',
  },
  shortIntro: {
    vi: 'Phát triển trọn luồng hệ thống phần cứng kết nối — từ thiết kế mạch PCB, lập trình firmware ESP32/STM32 (C/C++, FreeRTOS) và đấu nối tủ điều khiển PLC công nghiệp đến ứng dụng Android và nền tảng Cloud. Chuyên ngành Kỹ thuật IoT & Trí tuệ nhân tạo ứng dụng tại ĐH Công nghiệp TP.HCM (IUH).',
    en: 'Engineering dependable end-to-end connected hardware—from custom PCBs, ESP32/STM32 firmware (C/C++, FreeRTOS), and industrial PLC control panels to Android apps and Cloud telemetry. B.Eng. specialization in IoT & Applied AI at IUH.',
  },
  location: {
    vi: 'TP. Hồ Chí Minh',
    en: 'Ho Chi Minh City',
  },
  phone: {
    vi: '0986 002 210',
    en: '+84 986 002 210',
    rawTel: '+84986002210',
  },
  email: 'nguyengiabao100624@gmail.com',
  domain: 'bao.id.vn',
  domainUrl: 'https://bao.id.vn',
  heroGreeting: {
    vi: 'Xin chào, mình là',
    en: "Hello, I'm",
  },
  github: 'https://github.com/nguyengiabao100624',
  githubHandle: 'github.com/nguyengiabao100624',
  linkedin: 'https://www.linkedin.com/in/nguyengiabao100624/',
  linkedinHandle: 'linkedin.com/in/nguyengiabao100624',
  shcareLive: 'https://shcare.web.app',
  avatar: {
    src: '/images/avatar.webp',
    fallbackSrc: '/avatar.webp',
    filename: 'avatar.webp',
    alt: {
      vi: 'Ảnh chân dung Nguyễn Gia Bảo',
      en: 'Portrait of Nguyen Gia Bao',
    },
    telemetryCaption: {
      vi: 'IUH · IOT & APPLIED AI · 2027',
      en: 'IUH · IOT & APPLIED AI · 2027',
    },
    thesisStatus: {
      vi: 'Khóa luận Shcare',
      en: 'Thesis · Shcare',
    },
    liveDemoUrl: 'https://shcare.web.app',
    liveDemoLabel: 'shcare.web.app',
  },
  cv: {
    vi: {
      href: '/cv/Nguyen_Gia_Bao_CV_VI.pdf',
      filename: 'Nguyen_Gia_Bao_CV_VI.pdf',
      navLabel: 'Tải CV',
      heroLabel: 'Tải CV (PDF)',
      fullLabel: 'CV Tiếng Việt (PDF)',
      badge: 'PDF · BẢN TIẾNG VIỆT',
    },
    en: {
      href: '/cv/Nguyen_Gia_Bao_CV_EN.pdf',
      filename: 'Nguyen_Gia_Bao_CV_EN.pdf',
      navLabel: 'Download CV',
      heroLabel: 'Download CV (PDF)',
      fullLabel: 'English CV (PDF)',
      badge: 'PDF · ENGLISH VERSION',
    },
  },
  heroMetrics: [
    {
      badge: '04',
      value: { vi: '4 tủ PLC / IoT', en: '4 PLC / IoT Panels' },
      label: {
        vi: 'Đấu nối & chạy thử thực tế tại IoT Đại Việt',
        en: 'Wired & commissioned at Dai Viet IoT',
      },
    },
    {
      badge: '05',
      value: { vi: '5 dự án thực chiến', en: '5 Shipped Systems' },
      label: {
        vi: 'Từ PCB, Firmware & Audio DSP đến Edge AI',
        en: 'Spanning PCB, Firmware, Audio DSP & Edge AI',
      },
    },
    {
      badge: '16k',
      value: { vi: '16 kHz I2S', en: '16 kHz I2S Audio' },
      label: {
        vi: 'Ống nghe điện tử Shcare (ESP32-S3 & PCB)',
        en: 'Shcare digital stethoscope & custom PCB',
      },
    },
  ],
} as const

export const CAREER_OBJECTIVES = {
  shortTerm: {
    timeframe: { vi: 'Ngắn hạn (6–12 tháng)', en: 'Short-term (6–12 Months)' },
    body: {
      vi: 'Gia nhập vị trí Thực tập sinh có trợ cấp hoặc Fresher Embedded / IoT tại TP.HCM; nắm vững mã nguồn, kiến trúc phần cứng và quy trình kiểm thử trong 3 tháng đầu để trực tiếp đóng góp vào module cảm biến, firmware hoặc ứng dụng kết nối thiết bị.',
      en: 'Join a paid Internship or Fresher Embedded / IoT team in Ho Chi Minh City; master the codebase, hardware architecture, and testing workflow within the first 3 months to directly contribute to sensor drivers, firmware, or connected apps.',
    },
  },
  longTerm: {
    timeframe: { vi: 'Dài hạn (2–3 năm)', en: 'Long-term (2–3 Years)' },
    body: {
      vi: 'Phát triển thành Kỹ sư Hệ thống Nhúng & IoT vững tay nghề, có khả năng tự thiết kế và triển khai hoàn chỉnh sản phẩm công nghệ từ mạch phần cứng, firmware đến ứng dụng di động và hệ thống cloud.',
      en: 'Grow into a well-rounded Embedded Systems & IoT Engineer capable of designing and shipping complete connected products across hardware, firmware, mobile apps, and cloud services.',
    },
  },
} as const

export const PROJECTS: ProjectItem[] = [
  {
    id: 'shcare',
    isFlagship: true,
    badge: {
      vi: 'Khóa luận Tốt nghiệp · Nhóm 2 thành viên · 05/2026 – Hiện tại',
      en: 'Graduation Thesis · Team of 2 · 05/2026 – Present',
    },
    title: {
      vi: 'Shcare: Hệ thống Ống nghe Điện tử Thông minh & Theo dõi Từ xa',
      en: 'Shcare: Smart Digital Stethoscope & Remote Monitoring',
    },
    subtitle: {
      vi: 'Ống nghe số ESP32-S3, PCB tự gia công 70.05×102.05 mm & ứng dụng theo dõi từ xa',
      en: 'ESP32-S3 digital stethoscope, custom 70.05×102.05 mm PCB & remote monitoring stack',
    },
    overview: {
      vi: 'Thiết bị nhúng thu âm tim 16 kHz qua micro số I2S trên mạch PCB 1 lớp tự thiết kế, hiển thị màn hình cảm ứng 480×320 và lưu WAV offline. Đồng bộ thời gian thực qua WebSocket/REST với ứng dụng Android Jetpack Compose, backend Node.js/PostgreSQL và xử lý tín hiệu Python S1/S2.',
      en: 'Embedded stethoscope capturing 16 kHz I2S heart audio on a self-designed 1-layer PCB with a 480×320 touch LCD and offline SD WAV logging. Synced in real time over WebSocket/REST with a Jetpack Compose Android app, Node.js/PostgreSQL backend, and Python S1/S2 DSP pipeline.',
    },
    period: {
      vi: '05/2026 – Hiện tại',
      en: '05/2026 – Present',
    },
    role: {
      vi: 'Firmware ESP32-S3, Thiết kế PCB, Ứng dụng Android & Tích hợp hệ thống',
      en: 'ESP32-S3 Firmware, PCB Design, Android App & System Integration',
    },
    links: [
      {
        label: { vi: 'Mở Web Live', en: 'Open Live Web' },
        url: 'https://shcare.web.app',
        kind: 'demo',
      },
      {
        label: { vi: 'GitHub Showcase', en: 'GitHub Showcase' },
        url: 'https://github.com/nguyengiabao100624/Shcare-Smart-Health-Showcase',
        kind: 'github',
      },
    ],
    specs: [
      'ESP32-S3-N16R8',
      '70.05 × 102.05 mm',
      '16 kHz I2S',
      'LCD 480×320',
    ],
    highlights: [
      {
        vi: 'Phát triển firmware ESP32-S3 (C/C++, PlatformIO/ESP-IDF) thu âm tim 16 kHz qua micro số I2S (MSM261S4030H0), hiển thị màn hình cảm ứng LCD 480×320, lưu WAV offline trên microSD và tự thiết kế mạch PCB 1 lớp (70.05 × 102.05 mm) bằng KiCad.',
        en: 'Developed ESP32-S3 firmware (C/C++, PlatformIO/ESP-IDF) for 16 kHz I2S heart-sound capture (MSM261S4030H0), 480×320 touch LCD, offline microSD WAV logging, and a custom 1-layer KiCad PCB (70.05 × 102.05 mm).',
      },
      {
        vi: 'Xây dựng ứng dụng Android (Kotlin, Jetpack Compose) kết nối backend Node.js/Firebase/PostgreSQL qua WebSocket & REST API để điều khiển phiên đo, vẽ dạng sóng, phát lại âm lọc nhiễu và đồng bộ với shcare.web.app.',
        en: 'Built a Kotlin + Jetpack Compose Android app connected to Node.js/Firebase/PostgreSQL over WebSocket & REST API to control capture sessions, plot waveforms, play filtered audio, and sync with shcare.web.app.',
      },
      {
        vi: 'Phối hợp tích hợp module Python lọc nhiễu nền, ước tính nhịp tim BPM, đánh dấu tiếng tim S1/S2 và trợ lý hỏi đáp bản thu; kiểm thử luồng hoạt động thực tế từ thiết bị đến server.',
        en: 'Integrated the Python DSP/AI module for background denoising, BPM estimation, S1/S2 heart-sound marking, and recording Q&A; verified real hardware-to-server flows.',
      },
    ],
    architectureStages: [
      {
        step: '01',
        title: {
          vi: 'Phần cứng ESP32-S3 & PCB',
          en: 'ESP32-S3 Hardware & PCB',
        },
        summary: {
          vi: 'Firmware C/C++ (PlatformIO/ESP-IDF) thu âm tim 16 kHz qua micro số I2S (MSM261S4030H0), hiển thị màn hình cảm ứng LCD 480×320, lưu file WAV offline trên thẻ nhớ microSD, tự thiết kế mạch PCB 1 lớp (70.05 × 102.05 mm) bằng KiCad tích hợp nguồn sạc IP2312, đo pin INA226 và nguồn áp XL63070.',
          en: 'C/C++ firmware (PlatformIO/ESP-IDF) sampling 16 kHz heart audio via I2S MEMS mic (MSM261S4030H0), driving a 480×320 touch LCD, saving offline WAV files to microSD, on a self-designed 1-layer KiCad PCB (70.05 × 102.05 mm) with IP2312 charging, INA226 battery sensing, and XL63070 regulation.',
        },
        specs: ['ESP32-S3-N16R8', 'I2S 16 kHz', 'IP2312 · INA226 · XL63070', '70.05 × 102.05 mm'],
      },
      {
        step: '02',
        title: {
          vi: 'Truyền tải Realtime',
          en: 'Realtime Transport',
        },
        summary: {
          vi: 'Điều khiển phiên đo từ xa và truyền luồng dữ liệu âm thanh ổn định qua WebSocket & REST API giữa thiết bị ESP32-S3, điện thoại và máy chủ.',
          en: 'Coordinates remote capture sessions and streams audio buffers and device status reliably over WebSocket and REST API across the ESP32-S3 unit, phone, and server.',
        },
        specs: ['WebSocket', 'REST API', 'WAV Upload', 'Session Sync'],
      },
      {
        step: '03',
        title: {
          vi: 'Backend & Xử lý tín hiệu Python',
          en: 'Backend & Python DSP',
        },
        summary: {
          vi: 'Node.js, Firebase và PostgreSQL quản lý người dùng & phiên đo; tích hợp nhánh xử lý Python Shcare R9 (BiGRU-HSMM) phân đoạn tiếng tim S1/S2, khoanh vùng nghi nhiễu, tạo âm lọc NC1200 (0–1200 Hz), năng lượng Shannon và ước tính nhịp tim BPM-S1.',
          en: 'Node.js, Firebase, and PostgreSQL manage users and sessions while the Python Shcare R9 (BiGRU-HSMM) pipeline segments S1/S2 heart sounds, flags suspected-noise regions, derives NC1200 (0–1200 Hz) filtered audio, computes Shannon energy, and estimates BPM-S1.',
        },
        specs: ['Node.js · PostgreSQL', 'NC1200 · 0–1200 Hz', 'S1/S2 · Nghi nhiễu', 'Shannon · BPM-S1'],
      },
      {
        step: '04',
        title: {
          vi: 'Ứng dụng Android & Web Portal',
          en: 'Android App & Web Portal',
        },
        summary: {
          vi: 'Ứng dụng Android (Kotlin, Jetpack Compose) kết nối điều khiển đo, vẽ dạng sóng, phát lại âm đã lọc nhiễu và đồng bộ trực tiếp với cổng web shcare.web.app.',
          en: 'Android app (Kotlin, Jetpack Compose) controls recording sessions, renders waveforms, plays back noise-filtered audio, and syncs directly with the shcare.web.app portal.',
        },
        specs: ['Kotlin', 'Jetpack Compose', 'React · Basic', 'shcare.web.app'],
      },
    ],
    caseStudy: {
      problem: {
        vi: 'Ống nghe cơ học truyền thống không lưu được bản ghi để theo dõi diễn tiến tim phổi từ xa, trong khi mạch đấu dây rời dễ nhiễu nguồn và không thể đóng gói để kiểm thử thực tế.',
        en: 'Traditional acoustic stethoscopes cannot archive or share heart recordings remotely, while breadboard prototypes pick up power-rail noise and cannot survive practical handling.',
      },
      architecture: {
        vi: 'ESP32-S3-N16R8 thu âm I2S 16 kHz từ micro số MEMS gắn mặt nghe Spirit, ghi đồng thời file WAV xuống microSD và đẩy dữ liệu qua WebSocket/REST tới backend Node.js + PostgreSQL + Python DSP (lọc nhiễu, ước tính BPM, nhận diện S1/S2), đồng bộ kết quả trên Android Jetpack Compose và shcare.web.app.',
        en: 'ESP32-S3-N16R8 samples 16 kHz I2S audio from a digital MEMS mic coupled to a Spirit chestpiece, logs local WAV files to microSD, and streams via WebSocket/REST to a Node.js + PostgreSQL + Python DSP backend (denoising, BPM, S1/S2), synced to Android Jetpack Compose and shcare.web.app.',
      },
      whatIBuilt: [
        {
          vi: 'Firmware ESP32-S3 (C/C++, PlatformIO/ESP-IDF): lấy mẫu I2S 16 kHz, giao diện cảm ứng LCD 480×320, ghi WAV offline trên microSD và đồng bộ WebSocket/REST.',
          en: 'ESP32-S3 C/C++ firmware (PlatformIO/ESP-IDF): 16 kHz I2S capture, 480×320 touch LCD UI, offline microSD WAV logging, and WebSocket/REST sync.',
        },
        {
          vi: 'Tự thiết kế và đặt gia công mạch PCB 1 lớp (70.05 × 102.05 mm) trên KiCad tích hợp sạc pin IP2312, giám sát nguồn INA226, nguồn XL63070 và ngõ cắm I2S MEMS đôi.',
          en: 'Designed and fabricated a 1-layer KiCad PCB (70.05 × 102.05 mm) integrating IP2312 charging, INA226 power monitoring, XL63070 regulation, and dual I2S MEMS headers.',
        },
        {
          vi: 'Ứng dụng Android (Kotlin, Jetpack Compose) điều khiển phiên đo, vẽ dạng sóng tiếng tim, phát lại âm lọc nhiễu và kiểm thử tích hợp end-to-end cùng module Python.',
          en: 'Kotlin + Jetpack Compose Android app for session control, heart-sound waveform plotting, filtered playback, and end-to-end integration tests with Python DSP.',
        },
      ],
      honestLearnings: [
        {
          vi: 'Bố trí lớp phủ đồng đáy (copper pour Y11) và tách đường nguồn trên PCB 1 lớp ảnh hưởng rõ đến nền nhiễu micro I2S, cần đo kiểm thực tế nhiều vòng sau khi hàn mạch.',
          en: 'Ground copper pour (Y11) and power routing on a 1-layer PCB directly affect the I2S noise floor and required iterative bench checks after soldering.',
        },
        {
          vi: 'Lưu trữ WAV dự phòng trên thẻ microSD ngay tại thiết bị là điều bắt buộc để không mất bản ghi khi Wi-Fi gián đoạn trong lúc đo thực tế.',
          en: 'Local microSD WAV buffering proved essential so recordings are never lost when Wi-Fi drops mid-session.',
        },
      ],
      modalDiagrams: [
        {
          id: 'shcare-block-diagram',
          src: '/images/shcare-hardware-block-diagram.webp',
          fallbackSrc: '/shcare-hardware-block-diagram.webp',
          filename: 'shcare-hardware-block-diagram.webp',
          shortLabel: { vi: 'Sơ đồ khối phần cứng ESP32-S3', en: 'ESP32-S3 Hardware Block Diagram' },
          caption: {
            vi: 'Sơ đồ khối phần cứng ESP32-S3-N16R8, micro I2S, sạc IP2312, đo pin INA226, nguồn XL63070 & LCD 480×320',
            en: 'Hardware block diagram for ESP32-S3-N16R8, I2S MEMS mic, IP2312 charger, INA226 monitor, XL63070 regulator & 480×320 LCD',
          },
          specTag: 'BLOCK DIAGRAM · ESP32-S3',
          category: 'schematic',
          lightPaperBackdrop: true,
        },
        {
          id: 'shcare-cad-dimensions',
          src: '/images/shcare-pcb-cad-dimensions.webp',
          fallbackSrc: '/shcare-pcb-cad-dimensions.webp',
          filename: 'shcare-pcb-cad-dimensions.webp',
          shortLabel: { vi: 'Bản vẽ CAD 70.05×102.05 mm', en: 'CAD Dimensions 70.05×102.05 mm' },
          caption: {
            vi: 'Bản vẽ kích thước cơ khí PCB 70.05 × 102.05 mm khớp vỏ in 3D Shcare',
            en: 'Mechanical CAD outline and mounting dimensions (70.05 × 102.05 mm) matched to the 3D-printed Shcare enclosure',
          },
          specTag: 'CAD · 70.05 × 102.05 mm',
          category: 'schematic',
          lightPaperBackdrop: true,
        },
      ],
    },
    techStack: [
      { name: 'ESP32-S3' },
      { name: 'C/C++' },
      { name: 'ESP-IDF / PlatformIO' },
      { name: 'I2S 16 kHz' },
      { name: 'KiCad', isBasic: true },
      { name: 'Kotlin · Jetpack Compose' },
      { name: 'WebSocket / REST' },
      { name: 'Node.js' },
      { name: 'PostgreSQL' },
      { name: 'Firebase' },
      { name: 'Python DSP' },
      { name: 'React', isBasic: true },
    ],
    gallery: [
      {
        id: 'shcare-pcb-fab',
        src: '/images/shcare-pcb-fab-showcase.webp',
        fallbackSrc: '/shcare-pcb-fab-showcase.webp',
        filename: 'shcare-pcb-fab-showcase.webp',
        shortLabel: { vi: 'PCB Fab Y11', en: 'Y11 Gerber PCB' },
        caption: {
          vi: 'Bản PCB Fab 2 mặt từ file Gerber Y11 chốt: Top Silkscreen (Nguyễn Gia Bảo / Nguyễn Quang Danh) & lớp đồng đáy 1 lớp',
          en: 'Final Y11 dual-side fabrication view: Top Silkscreen signed Nguyễn Gia Bảo / Nguyễn Quang Danh + Bottom 1-layer Copper Pour',
        },
        specTag: '70.05 × 102.05 mm · Y11 GERBER · ESP32-S3-N16R8',
        category: 'hardware',
      },
      {
        id: 'shcare-prototype',
        src: '/images/shcare-stethoscope-real.webp',
        fallbackSrc: '/shcare-stethoscope-real.webp',
        filename: 'shcare-stethoscope-real.webp',
        shortLabel: { vi: 'Nguyên mẫu', en: 'Prototype' },
        caption: {
          vi: 'Nguyên mẫu thực tế vỏ in 3D tích hợp màn hình cảm ứng LCD 480×320 và mặt nghe Spirit',
          en: 'Real 3D-printed digital stethoscope housing with live 480×320 touch LCD & Spirit chestpiece',
        },
        specTag: 'ESP32-S3-N16R8 · 480×320 LCD · 16 kHz I2S',
        category: 'hardware',
        lightPaperBackdrop: true,
      },
      {
        id: 'shcare-pcb-assembled',
        src: '/images/shcare-pcb-real-assembled.webp',
        fallbackSrc: '/shcare-pcb-real-assembled.webp',
        filename: 'shcare-pcb-real-assembled.webp',
        shortLabel: { vi: 'Bo mạch đã hàn', en: 'Soldered PCB' },
        caption: {
          vi: 'Bo mạch PCB xanh thực tế (70.05 × 102.05 mm) đã hàn ESP32-S3-N16R8, dual I2S MEMS headers, INA226, IP2312, XL63070 & microSD',
          en: 'Fabricated & soldered 70.05 × 102.05 mm green PCB with ESP32-S3-N16R8, dual I2S MEMS headers, INA226, IP2312, XL63070, microSD',
        },
        specTag: 'ESP32-S3-N16R8 · 70.05 × 102.05 mm · INA226 / IP2312',
        category: 'hardware',
        lightPaperBackdrop: true,
      },
      {
        id: 'shcare-lcd-ui',
        src: '/images/shcare-lcd-ui-real.webp',
        fallbackSrc: '/shcare-lcd-ui-real.webp',
        filename: 'shcare-lcd-ui-real.webp',
        shortLabel: { vi: 'Giao diện LCD', en: 'Touch LCD' },
        caption: {
          vi: '4 màn hình giao diện LCD cảm ứng nhúng 480×320 chạy thực tế trên thiết bị ESP32-S3',
          en: '4 real on-device ESP32-S3 480×320 touch screen UI states',
        },
        specTag: 'ESP32-S3 · 480×320 TOUCH LCD UI',
        category: 'ui',
        lightPaperBackdrop: true,
      },
      {
        id: 'shcare-android-ai',
        src: '/images/shcare-android-ai-real.webp',
        fallbackSrc: '/shcare-android-ai-real.webp',
        filename: 'shcare-android-ai-real.webp',
        shortLabel: { vi: 'Android & AI', en: 'App & AI' },
        caption: {
          vi: 'Ứng dụng Android Jetpack Compose hiển thị sóng tim S1/S2 và màn hình trợ lý hỏi đáp AI Shcare thực tế',
          en: 'Real Android Jetpack Compose S1/S2 heart-sound screen & Shcare AI Q&A view',
        },
        specTag: 'KOTLIN · JETPACK COMPOSE · S1/S2 AI',
        category: 'ui',
        lightPaperBackdrop: true,
      },
    ],
  },
  {
    id: 'healthy365',
    category: 'iot',
    title: {
      vi: 'IoT Health Monitor & Ứng dụng Healthy365 Android',
      en: 'IoT Health Monitor & Healthy365 Android App',
    },
    subtitle: {
      vi: 'Thiết bị đeo đa cảm biến FreeRTOS & Ứng dụng theo dõi sức khỏe thời gian thực',
      en: 'Multi-sensor FreeRTOS wearable & real-time health monitoring Android app',
    },
    period: {
      vi: '01/2026 – 04/2026',
      en: '01/2026 – 04/2026',
    },
    role: {
      vi: 'Thiết kế thiết bị IoT & Lập trình Android',
      en: 'IoT Wearable Firmware & Android Development',
    },
    links: [
      {
        label: { vi: 'Firmware GitHub', en: 'Firmware GitHub' },
        url: 'https://github.com/nguyengiabao100624/IoT-Smart-Health-Monitor',
        kind: 'github',
      },
      {
        label: { vi: 'Android GitHub', en: 'Android GitHub' },
        url: 'https://github.com/nguyengiabao100624/Healthy365-Android',
        kind: 'github',
      },
    ],
    specs: ['ESP32 · FreeRTOS', 'TinyML Fall Detection', '4 Sensor Groups', 'Android Java'],
    highlights: [
      {
        vi: 'Thiết bị đeo ESP32 tích hợp 4 nhóm cảm biến (nhịp tim–SpO2 MAX30102, nhiệt độ MLX90614, định vị GPS, phát hiện té ngã MPU6050 bằng TinyML / Edge Impulse). Tổ chức firmware FreeRTOS theo task/queue chạy song song đọc cảm biến, cảnh báo biên và đồng bộ Firebase. Ứng dụng Android (Java) hiển thị biểu đồ thời gian thực (MPAndroidChart), lịch sử đo, ghép nối thiết bị qua mã QR, tìm bệnh viện gần nhất (Google Maps API) và trợ lý Gemini API.',
        en: 'ESP32 wearable integrating 4 sensor groups (HR/SpO2 MAX30102, temperature MLX90614, GPS, and MPU6050 fall detection via Edge Impulse TinyML). Structured FreeRTOS task/queue firmware for concurrent sampling, edge alerts, and Firebase sync, paired with a Java Android app (MPAndroidChart, QR device pairing, Google Maps API hospital lookup, Gemini API).',
      },
    ],
    caseStudy: {
      problem: {
        vi: 'Giám sát dấu hiệu sinh tồn và phát hiện té ngã trên thiết bị đeo tiêu thụ thấp đòi hỏi vừa lấy mẫu đa cảm biến liên tục không bị chặn bởi Wi-Fi, vừa đồng bộ dữ liệu rõ ràng trên điện thoại.',
        en: 'Monitoring vital signs and falls on a compact wearable requires non-blocking multi-sensor sampling isolated from Wi-Fi latency while keeping mobile alerts immediately readable.',
      },
      architecture: {
        vi: 'ESP32 tách tác vụ FreeRTOS riêng cho cụm cảm biến MAX30102, MLX90614, GPS, MPU6050, suy luận mô hình TinyML (Edge Impulse) tại biên và tác vụ gửi dữ liệu Firebase qua queue. Ứng dụng Healthy365 Android (Java) nhận luồng realtime, vẽ biểu đồ MPAndroidChart, hỗ trợ ghép nối QR, định vị bệnh viện Google Maps API và hỏi đáp Gemini API.',
        en: 'ESP32 isolates FreeRTOS tasks for MAX30102, MLX90614, GPS, MPU6050, on-device Edge Impulse TinyML inference, and queue-fed Firebase sync. The Java Healthy365 Android app plots live MPAndroidChart streams, pairs units via QR code, locates nearby hospitals via Google Maps API, and integrates Gemini API.',
      },
      whatIBuilt: [
        {
          vi: 'Thiết kế phần cứng tích hợp 4 nhóm cảm biến và tổ chức firmware FreeRTOS theo mô hình task/queue trên ESP32.',
          en: 'Integrated 4 sensor groups and structured concurrent FreeRTOS task/queue firmware on ESP32.',
        },
        {
          vi: 'Triển khai mô hình TinyML (Edge Impulse) phát hiện té ngã từ dữ liệu gia tốc MPU6050 ngay trên vi điều khiển.',
          en: 'Deployed an Edge Impulse TinyML fall-detection model running directly on MPU6050 accelerometer streams.',
        },
        {
          vi: 'Xây dựng hoàn chỉnh ứng dụng Android (Java): biểu đồ MPAndroidChart, lưu lịch sử, đăng nhập, quét QR ghép nối, Google Maps API và Gemini API.',
          en: 'Built the Java Android app featuring live MPAndroidChart charts, history, login, QR pairing, Google Maps API, and Gemini API.',
        },
      ],
      honestLearnings: [
        {
          vi: 'Dùng FreeRTOS queue tách tác vụ lấy mẫu I2C khỏi tác vụ đồng bộ Firebase giúp cảm biến MAX30102 ổn định hơn rõ rệt khi mạng yếu.',
          en: 'Decoupling I2C sampling from Firebase network writes via FreeRTOS queues prevented MAX30102 dropouts under weak Wi-Fi.',
        },
        {
          vi: 'Thu thập đủ mẫu chuyển động thường ngày (ngồi xuống, vung tay) là yếu tố quyết định để giảm cảnh báo té ngã giả trên MPU6050.',
          en: 'Collecting varied daily-movement negative samples was key to reducing false TinyML fall triggers on MPU6050.',
        },
      ],
    },
    techStack: [
      { name: 'ESP32' },
      { name: 'FreeRTOS' },
      { name: 'TinyML / Edge Impulse' },
      { name: 'MAX30102 / MLX90614 / MPU6050 / GPS' },
      { name: 'Android (Java)' },
      { name: 'Firebase' },
      { name: 'MPAndroidChart' },
      { name: 'Google Maps API' },
    ],
  },
  {
    id: 'maze-solver',
    category: 'ai',
    title: {
      vi: 'AI Maze Solver: Mô phỏng Bầy Robot Tìm đường',
      en: 'AI Maze Solver: Multi-Robot Pathfinding Simulation',
    },
    subtitle: {
      vi: 'Bầy 16 robot tiến hóa mạng RNN thuần NumPy trên ROS2 / Gazebo',
      en: '16-robot swarm evolving pure-NumPy RNN controllers in ROS2 / Gazebo',
    },
    period: {
      vi: '03/2026 – 05/2026',
      en: '03/2026 – 05/2026',
    },
    role: {
      vi: 'Thuật toán tiến hóa & Mô phỏng Robotics',
      en: 'Evolutionary Algorithms & Robotics Simulation',
    },
    links: [
      {
        label: { vi: 'GitHub', en: 'GitHub' },
        url: 'https://github.com/nguyengiabao100624/AI-Maze-Solver',
        kind: 'github',
      },
    ],
    specs: ['ROS2 / Gazebo', '16 Robots', '5×5 Random Maze', 'Pure NumPy RNN', 'BFS Fitness'],
    highlights: [
      {
        vi: 'Mô phỏng bầy 16 robot di chuyển trong mê cung 5×5 sinh ngẫu nhiên trên ROS2 / Gazebo. Tự cài đặt Thuật toán Di truyền (Genetic Algorithm) huấn luyện mạng nơ-ron hồi quy (RNN) gọn nhẹ bằng thuần NumPy (không dùng PyTorch/TensorFlow), kết hợp bản đồ khoảng cách BFS chấm điểm fitness giúp bầy robot cải thiện khả năng tìm lối ra qua từng thế hệ.',
        en: 'Simulated a 16-robot swarm navigating randomized 5×5 mazes in ROS2 / Gazebo. Implemented a pure-NumPy Genetic Algorithm evolving lightweight RNN controllers (without PyTorch/TensorFlow), guided by a BFS distance-map fitness function to steadily improve exit convergence across generations.',
      },
    ],
    caseStudy: {
      problem: {
        vi: 'Xây dựng bộ điều khiển tự học tìm đường cho nhiều robot trong mê cung thay đổi ngẫu nhiên mà không phụ thuộc vào thư viện học sâu nặng nề, giúp kiểm soát trực tiếp cấu trúc mạng và cơ chế tiến hóa.',
        en: 'Build a self-learning navigation controller for multiple robots in randomized mazes without deep-learning frameworks, exposing exact matrix mechanics and evolutionary selection.',
      },
      architecture: {
        vi: 'ROS2 / Gazebo chạy song song 16 robot trong mê cung 5×5 sinh ngẫu nhiên. Mỗi cá thể dùng mạng RNN thuần NumPy nhận dữ liệu cảm biến khoảng cách để ra lệnh vận tốc; thuật toán BFS tính khoảng cách ngắn nhất tới đích làm hàm fitness cho Genetic Algorithm chọn lọc, lai ghép và đột biến.',
        en: 'ROS2 / Gazebo runs 16 parallel robots inside randomized 5×5 mazes. Each agent maps range readings to velocity commands through a pure-NumPy RNN while BFS shortest-path distance maps score fitness for Genetic Algorithm selection, crossover, and mutation.',
      },
      whatIBuilt: [
        {
          vi: 'Cài đặt mạng RNN gọn nhẹ và toàn bộ toán tử Genetic Algorithm hoàn toàn bằng Python + NumPy (không dùng PyTorch/TensorFlow).',
          en: 'Implemented the compact RNN forward pass and full Genetic Algorithm pipeline purely in Python + NumPy (zero PyTorch/TensorFlow).',
        },
        {
          vi: 'Tích hợp môi trường mô phỏng 16 robot trên ROS2 / Gazebo cùng hàm chấm điểm khoảng cách BFS.',
          en: 'Connected the 16-robot ROS2 / Gazebo simulation environment with BFS shortest-path fitness evaluation.',
        },
      ],
      honestLearnings: [
        {
          vi: 'Đổi hàm fitness từ khoảng cách đường chim bay sang khoảng cách đường đi ngắn nhất BFS giúp bầy robot thoát khỏi bẫy kẹt tường hiệu quả hơn nhiều.',
          en: 'Replacing straight-line Euclidean distance with BFS shortest-path distance prevented swarm stagnation behind interior walls.',
        },
      ],
    },
    techStack: [
      { name: 'Python' },
      { name: 'Pure NumPy' },
      { name: 'Genetic Algorithm' },
      { name: 'RNN' },
      { name: 'BFS Fitness' },
      { name: 'ROS2' },
      { name: 'Gazebo' },
    ],
  },
  {
    id: 'bitline',
    category: 'dsp',
    title: {
      vi: 'BITLINE: Kiểm chứng Hi-Res & Cầu nối Bit-Perfect WASAPI',
      en: 'BITLINE: Hi-Res Audio Verifier & WASAPI Bit-Perfect Engine',
    },
    subtitle: {
      vi: 'Phần mềm Windows đo phổ FFT Lossless thật/giả, cầu nối WASAPI Exclusive & DSP 64-bit',
      en: 'Windows FFT Hi-Res authenticity analyzer, WASAPI Exclusive bridge & 64-bit DSP engine',
    },
    period: {
      vi: '10/2026 – 12/2026 · v6.15.1',
      en: '10/2026 – 12/2026 · v6.15.1',
    },
    role: {
      vi: 'Dự án cá nhân · Audio DSP & Hệ thống Windows',
      en: 'Personal Project · Audio DSP & Windows Systems',
    },
    links: [
      {
        label: { vi: 'Tải bản cài (.exe)', en: 'Windows Installer (.exe)' },
        url: 'https://github.com/nguyengiabao100624/bitline-releases/releases/latest',
        kind: 'release',
      },
      {
        label: { vi: 'GitHub Releases', en: 'GitHub Releases' },
        url: 'https://github.com/nguyengiabao100624/bitline-releases',
        kind: 'github',
      },
    ],
    specs: ['WASAPI Exclusive', 'Kaiser-Sinc 384-tap', 'True-Peak -0.30 dBTP', 'Peace EQ 64-bit'],
    highlights: [
      {
        vi: 'Phân tích phổ FFT thời gian thực và kiểm định độ sâu 24-bit để phân biệt nhạc Hi-Res 96/192 kHz thật với file upsample giả cắt phổ 22 kHz, kèm bảng đối chiếu 5 lớp từ nguồn phát tới DAC. Tích hợp cầu nối WASAPI Exclusive (MMCSS Pro Audio) và vòng đệm Bluetooth thích nghi, bộ lấy mẫu Kaiser-Sinc 384-tap SIMD (0.0001 dB), 1-LSB TPDF Dither, chập Gardner 16.384-tap 0 ms cho Peace EQ và đo đỉnh 4x ITU-R BS.1770-4 True-Peak (v6.15.1, xác thực SHA-256).',
        en: 'Real-time FFT spectral-cutoff and 24-bit depth analyzer distinguishing true 96/192 kHz Hi-Res masters from 22 kHz brickwalled fake upsamples alongside a 5-layer source-to-DAC routing audit. Pairs a 1-click WASAPI Exclusive (MMCSS Pro Audio) & adaptive Bluetooth bridge with polyphase Kaiser-Sinc 384-tap SIMD (0.0001 dB), 1-LSB TPDF Dither, 16,384-tap Gardner zero-latency Peace EQ, and 4x ITU-R BS.1770-4 True-Peak metering (SHA-256 verified Windows x64 v6.15.1).',
      },
    ],
    caseStudy: {
      problem: {
        vi: 'Windows Shared Mixer tự động ép tần số lấy mẫu cố định và kích hoạt bộ nén CAudioLimiter, trong khi nhiều file gắn mác Lossless Hi-Res thực chất chỉ là bản 16-bit/44.1 kHz nâng mẫu giả bị cắt cứng ở 22 kHz — khiến người dùng thiếu công cụ vừa kiểm chứng phổ tần thật vừa truyền luồng Bit-Exact thẳng xuống DAC.',
        en: 'Windows Shared Mixer enforces fixed sample-rate conversion and CAudioLimiter compression while many labeled Hi-Res files are 16-bit/44.1 kHz transcodes brickwalled at 22 kHz—leaving listeners without a unified tool to audit spectral truth and route bit-exact streams directly to hardware DACs.',
      },
      architecture: {
        vi: 'Ứng dụng C# / .NET WPF kết hợp máy phân tích phổ FFT bất đồng bộ & độ sâu bit thực, trình kiểm toán 5 lớp đường truyền (Nguồn -> App -> Windows Mixer/APO -> Giao thức -> DAC) và cầu nối luồng ưu tiên MMCSS Pro Audio sang WASAPI Exclusive hoặc Bluetooth thích nghi, vận hành chuỗi DSP dấu phẩy động 64-bit (Kaiser-Sinc 384-tap SIMD, chập phân hoạch Gardner 16.384-tap độ trễ 0 ms, đo đỉnh 4x ITU-R BS.1770-4 True-Peak -0.30 dBTP và 1-LSB TPDF Dither).',
        en: 'C# / .NET WPF engine pairing an asynchronous FFT spectral-cutoff & effective bit-depth analyzer with a 5-layer signal-path auditor (Source -> App -> Windows Mixer/APO -> Transport -> Hardware DAC) and an MMCSS Pro Audio WASAPI Exclusive / adaptive Bluetooth bridge running 64-bit floating-point DSP (Kaiser-Sinc 384-tap SIMD, 16,384-tap Gardner zero-latency convolution, 4x ITU-R BS.1770-4 True-Peak -0.30 dBTP protection, and 1-LSB TPDF Dither).',
      },
      whatIBuilt: [
        {
          vi: 'Phát triển thuật toán đo điểm cắt phổ FFT tự động và kiểm định histogram bit-depth để phát hiện chính xác file 96/192 kHz thật so với bản transcode/upsample giả, đồng thời rà soát trực quan 5 lớp đường truyền tới DAC.',
          en: 'Built automated FFT spectral-cutoff detection and bit-depth histogram auditing to separate genuine 96/192 kHz masters from fake upsamples alongside a live 5-layer source-to-DAC routing inspector.',
        },
        {
          vi: 'Xây dựng cầu nối âm thanh toàn hệ thống sang WASAPI Exclusive (luồng MMCSS Pro Audio) và bộ bù trôi xung nhịp PI cho đầu ra Bluetooth, tích hợp tái lấy mẫu đa pha Kaiser-Sinc 384-tap SIMD (gợn dải thông 0.0001 dB) và 1-LSB TPDF Dither.',
          en: 'Engineered the system-wide WASAPI Exclusive bridge (MMCSS Pro Audio threads) and PI clock-drift compensation loop for Bluetooth endpoints, integrating polyphase Kaiser-Sinc 384-tap SIMD resampling (0.0001 dB ripple) and 1-LSB TPDF Dither.',
        },
        {
          vi: 'Cài đặt bộ chập phân hoạch Gardner 16.384-tap 64-bit độ trễ 0 ms nạp trực tiếp cấu hình Peace / Equalizer APO, đồng hồ đo đỉnh 4x ITU-R BS.1770-4 True-Peak (-0.30 dBTP) và đóng gói bộ cài Windows x64 v6.15.1 kèm mã băm SHA-256.',
          en: 'Implemented 64-bit 16,384-tap Gardner zero-latency partitioned convolution for Peace / Equalizer APO profiles, 4x ITU-R BS.1770-4 True-Peak L/R metering (-0.30 dBTP), and SHA-256 verified Windows x64 installer packaging (v6.15.1).',
        },
      ],
      honestLearnings: [
        {
          vi: 'Khởi tạo AudioClient.Initialize ở chế độ WASAPI Exclusive trên nhiều chip DAC rời dễ trả mã lỗi lệch chu kỳ đệm phần cứng 0x88890014 (AUDCLNT_E_BUFFER_SIZE_NOT_ALIGNED); phải tính lại kích thước khung đệm theo bội số chu kỳ thiết bị và bổ sung vòng khóa PI chống trôi xung giữa cáp ảo với DAC/Bluetooth.',
          en: 'Calling AudioClient.Initialize in WASAPI Exclusive mode across external USB DACs frequently triggers hardware buffer-alignment error 0x88890014; aligning frame counts to exact device periods and adding a PI clock-drift loop kept virtual-cable-to-DAC/Bluetooth bridging glitch-free.',
        },
        {
          vi: 'Quét 4 lớp khóa Windows Registry của Equalizer APO trước khi nạp cấu hình Peace giúp ngăn tình trạng cộng dồn EQ hai lần gây vỡ tiếng; kho bitline-releases hiện phát hành bản cài đặt .exe đóng mã nguồn chính thức kèm bảng kiểm chứng SHA-256.',
          en: 'Auditing 4 Windows Registry APO hook layers before loading Peace profiles prevented double-EQ gain clipping; bitline-releases transparently distributes official closed-source Windows .exe builds verified with SHA-256 checksums.',
        },
      ],
      modalDiagrams: [
        {
          id: 'bitline-studio-ui',
          src: '/images/bitline-studio-real.webp',
          fallbackSrc: '/bitline-studio-real.webp',
          filename: 'bitline-studio-real.webp',
          shortLabel: {
            vi: 'Giao diện Studio & Bảng đối chiếu 5 lớp',
            en: 'BITLINE Studio & 5-Layer Signal Audit',
          },
          caption: {
            vi: 'Giao diện thực tế BITLINE kiểm chứng FLAC 96 kHz / 24-bit (phổ 36.8 kHz) và công tắc cầu nối Bit-Perfect toàn máy',
            en: 'Live BITLINE Studio auditing a true 96 kHz / 24-bit FLAC stream (36.8 kHz spectrum) with system-wide Bit-Perfect bridge controls',
          },
          specTag: 'BITLINE STUDIO · WASAPI',
          category: 'ui',
        },
        {
          id: 'bitline-themes-ui',
          src: '/images/bitline-themes-real.webp',
          fallbackSrc: '/bitline-themes-real.webp',
          filename: 'bitline-themes-real.webp',
          shortLabel: {
            vi: '6 Bảng màu Hi-Fi & 3 Bố cục hiển thị',
            en: '6 Hi-Fi Themes & 3 Adaptive Layouts',
          },
          caption: {
            vi: 'Bảng cấu hình 6 chủ đề tương phản cao và 3 bố cục (Studio, Split 2 cột, Tối giản) hỗ trợ thu phóng PerMonitorV2 DPI',
            en: 'Settings view showcasing 6 high-contrast themes and 3 adaptive layouts (Studio, 2-Column Split, Minimal) with PerMonitorV2 DPI scaling',
          },
          specTag: '6 THEMES · 3 LAYOUTS',
          category: 'ui',
        },
      ],
    },
    techStack: [
      { name: 'WASAPI Exclusive' },
      { name: 'C# / .NET · WPF' },
      { name: 'Audio DSP 64-bit' },
      { name: 'Kaiser-Sinc SIMD' },
      { name: 'FFT & True-Peak' },
      { name: 'Equalizer APO' },
      { name: 'SHA-256 Release' },
    ],
  },
  {
    id: 'xeomptb',
    category: 'ai',
    title: {
      vi: 'XE ÔM PTB · KROMA: Photobooth AI 478 Điểm Mốc & WebGL2',
      en: 'XE OM PTB · KROMA: 478-Landmark Face AR & WebGL2 Studio',
    },
    subtitle: {
      vi: 'Thị giác MediaPipe WASM 478 mốc tại biên, shader màu WebGL2 Kawase & xuất ảnh 300 DPI offline',
      en: '100% client-side MediaPipe WASM 478-pt Face AR, WebGL2 Kawase shaders & 300 DPI compositor',
    },
    period: {
      vi: '11/2026 – 12/2026 · V3',
      en: '11/2026 – 12/2026 · V3',
    },
    role: {
      vi: 'Dự án cá nhân · Thị giác AI Biên & Đồ họa WebGL2',
      en: 'Personal Project · Edge Vision AI & WebGL2',
    },
    links: [
      {
        label: { vi: 'Mở Web Live', en: 'Open Live Web' },
        url: 'https://nguyengiabao100624.github.io/xe-om-photobooth/',
        kind: 'demo',
      },
      {
        label: { vi: 'GitHub', en: 'GitHub' },
        url: 'https://github.com/nguyengiabao100624/xe-om-photobooth',
        kind: 'github',
      },
    ],
    specs: ['MediaPipe WASM 478-pt', 'WebGL2 GLSL', '300 DPI Offline', '765 FSM Tests'],
    highlights: [
      {
        vi: 'Vận hành 100% cục bộ bằng WebRTC và MediaPipe WASM trích xuất 478 mốc khuôn mặt 3D (0 byte tải ảnh lên mạng, hoạt động offline) để tính 12 điểm neo giải phẫu và góc nghiêng atan2 tự khớp phụ kiện AR đa khuôn mặt trên dải ảnh 4-cut. Kết hợp pipeline shader WebGL2 GLSL (Kawase glow, 20 LUT màu, tự chuyển Canvas2D khi mất ngữ cảnh GPU), xuất ảnh 300 DPI và kiểm thử tự động 765 trạng thái FSM.',
        en: 'Runs 100% client-side via WebRTC and local MediaPipe WASM 478-point 3D face mesh (0-byte image upload, offline-ready), computing 12 anatomical anchors and atan2 head-roll pose to auto-align AR props across multi-face 4-cut strips. Pairs a dual-backend WebGL2 GLSL shader pipeline (4-tap Kawase glow, 20 studio LUTs, automatic Canvas2D context-loss fallback) with 300 DPI export and 765 FSM tests.',
      },
    ],
    caseStudy: {
      problem: {
        vi: 'Các ứng dụng photobooth nền web thường gửi ảnh cá nhân lên máy chủ để xử lý màu/gắn sticker, gây rủi ro quyền riêng tư và không chạy được khi mất mạng, đồng thời dễ sập trắng trang khi Safari iOS thu hồi bộ nhớ WebGL.',
        en: 'Browser photobooths typically upload private camera frames to cloud servers for filters or stickers—introducing privacy risk and offline failure—while crashing on mobile Safari whenever iOS reclaims WebGL GPU memory.',
      },
      architecture: {
        vi: 'Kiến trúc 100% xử lý tại biên trên trình duyệt: luồng camera WebRTC đưa qua MediaPipe Face Landmarker WASM đóng gói cục bộ để suy luận 478 tọa độ 3D, ánh xạ sang 12 vùng neo giải phẫu và ma trận xoay atan2; khung hình được chỉnh màu thời gian thực bằng Fragment Shader WebGL2 (#version 300 es, 4-tap Kawase bloom + 20 LUT) có lớp dự phòng Canvas2D tự động và bộ kết xuất in ấn 300 DPI.',
        en: '100% on-device browser pipeline: WebRTC camera frames feed locally bundled MediaPipe Face Landmarker WASM binaries to infer 478 3D coordinates, mapping 12 anatomical zones and atan2 roll transforms, followed by a real-time WebGL2 Fragment Shader color engine (#version 300 es, 4-tap Kawase bloom + 20 LUTs) with automatic Canvas2D failover and a lossless 300 DPI print compositor.',
      },
      whatIBuilt: [
        {
          vi: 'Xây dựng engine AR khuôn mặt bằng MediaPipe WASM cục bộ trích xuất 478 điểm mốc 3D, tự động tính tỷ lệ khoảng cách hai mắt và góc nghiêng đầu atan2 để gắn khớp phụ kiện cho nhiều người trên cùng 4 khung chụp kèm gizmo chỉnh tay trên canvas.',
          en: 'Built the local MediaPipe WASM Face AR engine extracting 478 3D landmarks, computing inter-ocular scale and atan2 head-roll angles to auto-place props across multiple subjects in 4-cut strips with interactive canvas gizmos.',
        },
        {
          vi: 'Thiết kế pipeline xử lý ảnh hai tầng WebGL2 GLSL (20 chất màu studio, Kawase soft glow, hạt film, quang sai, 8 tham số quang học) tự động chuyển mượt sang bộ dựng Canvas2D khi bắt sự kiện webglcontextlost.',
          en: 'Engineered the dual-backend WebGL2 GLSL color pipeline (20 studio grades, Kawase soft glow, halation, film grain, 8 optical uniforms) with seamless Canvas2D failover on webglcontextlost events.',
        },
        {
          vi: 'Phát triển bộ ghép bản in 300 DPI đa định dạng (PNG lossless, tờ in 4×6 PDF, GIF, MP4/WebM) và hệ thống kiểm thử 6 lớp (765 phép chuyển máy trạng thái FSM, hơn 15.000 ca fuzz fast-check, Playwright đa thiết bị và chuẩn WCAG 2.2 AA).',
          en: 'Developed the multi-format 300 DPI print compositor (lossless PNG, 4×6 print-sheet PDF, GIF, MP4/WebM) backed by a 6-layer test suite (765 FSM state transitions, 15,000+ fast-check property fuzz cases, Playwright E2E, and WCAG 2.2 AA).',
        },
      ],
      honestLearnings: [
        {
          vi: 'Trình duyệt Safari trên iOS rất dễ thu hồi ngữ cảnh WebGL2 khi mở đồng thời camera độ phân giải cao và bộ đệm xuất ảnh 300 DPI; thiết kế kiến trúc shader tách trạng thái giúp chuyển tức thì sang nhánh Canvas2D mà không làm mất phiên chụp 4 tấm của người dùng.',
          en: 'Mobile Safari aggressively reclaims WebGL2 contexts when high-resolution WebRTC streams coexist with 300 DPI offscreen export buffers; keeping filter parameters backend-agnostic enabled instant Canvas2D fallback without losing captured frames.',
        },
        {
          vi: 'Đóng gói trực tiếp file nhị phân MediaPipe WASM và mô hình điểm mốc ngay trong tài nguyên tĩnh thay vì gọi CDN bên ngoài giúp loại bỏ độ trễ tải lần đầu và đảm bảo tính năng AI AR vẫn chạy trọn vẹn khi ngắt kết nối Internet.',
          en: 'Bundling MediaPipe WASM binaries and face-landmarker weights locally instead of fetching external CDNs eliminated cold-start network failures and guaranteed full offline Face AR operation.',
        },
      ],
      modalDiagrams: [
        {
          id: 'xeomptb-ar-studio',
          src: '/images/xeomptb-ar-studio-real.webp',
          fallbackSrc: '/xeomptb-ar-studio-real.webp',
          filename: 'xeomptb-ar-studio-real.webp',
          shortLabel: {
            vi: 'AI tự gắn phụ kiện 478 điểm mốc & Gizmo trực quan',
            en: '478-Landmark Auto-Prop Alignment & Canvas Gizmo',
          },
          caption: {
            vi: 'Studio tự động nhận diện nhiều khuôn mặt trên cả 4 khung ảnh để gắn khớp phụ kiện theo góc nghiêng mắt và chỉnh trực tiếp trên canvas',
            en: 'Studio automatically detecting multiple faces across all 4 frames for head-tilt-aligned AR props with on-canvas transform gizmos',
          },
          specTag: 'MEDIAPIPE WASM · 478-PT AR',
          category: 'ui',
        },
        {
          id: 'xeomptb-webgl-color',
          src: '/images/xeomptb-webgl-color-real.webp',
          fallbackSrc: '/xeomptb-webgl-color-real.webp',
          filename: 'xeomptb-webgl-color-real.webp',
          shortLabel: {
            vi: 'Pipeline 20 chất màu WebGL2 GLSL & Kawase Glow',
            en: '20 WebGL2 GLSL Studio Color Grades & Kawase Glow',
          },
          caption: {
            vi: 'Bộ xử lý màu thời gian thực bằng Fragment Shader WebGL2 với 8 tham số quang học và cơ chế tự chuyển Canvas2D khi thiết bị thu hồi GPU',
            en: 'Real-time WebGL2 Fragment Shader color grading with 8 optical uniforms and automatic Canvas2D fallback under GPU context reclamation',
          },
          specTag: 'WEBGL2 GLSL · 300 DPI',
          category: 'ui',
        },
      ],
    },
    techStack: [
      { name: 'MediaPipe WASM (478-pt)' },
      { name: 'WebGL2 GLSL' },
      { name: 'WebRTC' },
      { name: 'React / TypeScript', isBasic: true },
      { name: 'Canvas 300 DPI' },
      { name: 'Vitest · Playwright' },
    ],
  },
]

export const INTERNSHIP = {
  role: {
    vi: 'Thực tập sinh Kỹ thuật AIoT',
    en: 'AIoT Engineering Intern',
  },
  company: {
    vi: 'Công ty Cổ phần Công nghệ IoT Đại Việt',
    en: 'Dai Viet IoT Technology JSC',
  },
  metadataPill: {
    vi: '06/2026 – 08/2026 · Bộ phận Kỹ thuật – Lắp đặt & Bảo trì · TP. Hồ Chí Minh',
    en: '06/2026 – 08/2026 · Technical Dept. — Installation & Maintenance · HCMC',
  },
  proofBlocks: {
    assembly: {
      title: {
        vi: 'Lắp ráp tủ điện & Bo mạch Gateway',
        en: 'Panel Assembly & Gateway Commissioning',
      },
      points: [
        {
          vi: 'Tham gia vẽ sơ đồ đấu nối, cắt dây, bấm đầu cos, gắn tag, đo thông mạch và chạy thử 4 tủ điện điều khiển: tủ EC dùng PLC Xinje, tủ giám sát nhiệt độ, tủ tưới tự động dùng Gateway NavisMod, và tủ RO dùng biến tần KAMAN kết nối giám sát qua nền tảng Navis Smart Industry.',
          en: 'Assisted with wiring schematics, cutting wires, crimping ferrules, tagging, continuity testing, and commissioning 4 control panels: an EC panel with Xinje PLC, a temperature monitoring panel, an automated irrigation panel with NavisMod Gateway, and an RO panel with a KAMAN VFD monitored on Navis Smart Industry.',
        },
        {
          vi: 'Lắp module SMS, nạp firmware và kiểm tra hoàn thiện bo mạch Gateway IoT trước khi đóng vỏ; đo kiểm dây pha (L)/trung tính (N) và hỗ trợ lắp đặt thiết bị Smart Home Zigbee (công tắc đèn, cảm biến cửa, Raspberry Pi).',
          en: 'Installed SMS modules, flashed firmware, and verified IoT Gateway PCBs prior to enclosure assembly; checked live (L)/neutral (N) mains lines and supported Zigbee Smart Home installations (light switches, door sensors, Raspberry Pi).',
        },
      ],
    },
    fieldFaults: {
      title: {
        vi: '2 Sự cố hiện trường đã cùng xử lý',
        en: '2 Field Faults Resolved On-Site',
      },
      cases: [
        {
          site: {
            vi: 'Hệ thống RO — Công ty Phương Nam',
            en: 'RO Water System — Phuong Nam Company',
          },
          detail: {
            vi: 'Khắc phục lỗi không đọc được cảm biến lưu lượng bằng cách bổ sung đấu nối vào ngõ vào X0 PLC và kéo anten Wi-Fi rời ra ngoài tủ kim loại để ổn định tín hiệu truyền dữ liệu.',
            en: 'Resolved missing flow-sensor readings by wiring the pulse input to PLC terminal X0 and routing an external Wi-Fi antenna outside the metal cabinet to stabilize telemetry.',
          },
        },
        {
          site: {
            vi: 'Hệ lọc nước Inox 304 — Xưởng Hoàn Tiến',
            en: 'Inox 304 Filtration — Hoan Tien Workshop',
          },
          detail: {
            vi: 'Kiểm tra và thay mới chân đế cảm biến phao bị hư trong quá trình lắp đặt thực tế, đảm bảo hệ thống vận hành đóng ngắt ổn định.',
            en: 'Inspected and replaced a damaged float-switch mounting bracket during field installation, restoring reliable automatic pump cut-off.',
          },
        },
      ],
    },
  },
  gallery: [
    {
      id: 'intern-wiring',
      src: '/images/intern-wiring-action.webp',
      fallbackSrc: '/intern-wiring-action.webp',
      filename: 'intern-wiring-action.webp',
      shortLabel: { vi: 'Đấu nối tủ PLC Xinje', en: 'PLC Xinje Wiring' },
      caption: {
        vi: 'Trực tiếp đấu nối dây & kiểm tra tủ điện PLC Xinje',
        en: 'Direct hands-on wiring and inspection of a Xinje PLC control cabinet',
      },
      specTag: 'PLC XINJE · PANEL WIRING',
      category: 'field' as const,
    },
    {
      id: 'intern-gateway',
      src: '/images/intern-gateway-bench.webp',
      fallbackSrc: '/intern-gateway-bench.webp',
      filename: 'intern-gateway-bench.webp',
      shortLabel: { vi: 'Nạp firmware Gateway IoT', en: 'Gateway Bench Test' },
      caption: {
        vi: 'Cấp nguồn bàn & nạp firmware hoàn thiện bo Gateway IoT',
        en: 'Bench power supply bring-up and firmware flashing for IoT Gateway boards',
      },
      specTag: 'BENCH · FIRMWARE FLASH',
      category: 'field' as const,
    },
    {
      id: 'intern-cabinet',
      src: '/images/intern-cabinet-temp.webp',
      fallbackSrc: '/intern-cabinet-temp.webp',
      filename: 'intern-cabinet-temp.webp',
      shortLabel: { vi: 'Tủ giám sát nhiệt độ IoT', en: 'IoT Temp Cabinet' },
      caption: {
        vi: 'Tủ giám sát nhiệt độ IoT hoàn thiện',
        en: 'Completed IoT temperature monitoring panel (24VDC, breakers, Navis Gateway)',
      },
      specTag: '24VDC · NAVIS GATEWAY',
      category: 'field' as const,
    },
    {
      id: 'intern-hmi',
      src: '/images/intern-hmi-screen.webp',
      fallbackSrc: '/intern-hmi-screen.webp',
      filename: 'intern-hmi-screen.webp',
      shortLabel: { vi: 'HMI hệ thống RO', en: 'RO System HMI' },
      caption: {
        vi: 'HMI hệ thống RO thực tế (54 m³/h · EC 0.183 mS/cm · pH 8.47)',
        en: 'Live RO system HMI readout (54 m³/h · EC 0.183 mS/cm · pH 8.47)',
      },
      specTag: '54 m³/h · EC 0.183 · pH 8.47',
      category: 'field' as const,
    },
    {
      id: 'intern-schematic-x0',
      src: '/images/intern-schematic-plc-x0.webp',
      fallbackSrc: '/intern-schematic-plc-x0.webp',
      filename: 'intern-schematic-plc-x0.webp',
      shortLabel: { vi: 'Sơ đồ X0 PLC & RS485', en: 'PLC X0 & RS485 CAD' },
      caption: {
        vi: 'Sơ đồ ngõ vào X0 PLC GT-070-30MT-G & RS485',
        en: 'Wiring schematic for flow-sensor input X0 on PLC GT-070-30MT-G & RS485',
      },
      specTag: 'CAD · GT-070-30MT-G · X0',
      category: 'schematic' as const,
      lightPaperBackdrop: true,
    },
    {
      id: 'intern-schematic-irrigation',
      src: '/images/intern-schematic-irrigation.webp',
      fallbackSrc: '/intern-schematic-irrigation.webp',
      filename: 'intern-schematic-irrigation.webp',
      shortLabel: { vi: 'Sơ đồ tủ tưới NavisMod', en: 'NavisMod Irrigation CAD' },
      caption: {
        vi: 'Sơ đồ đấu nối tủ tưới NavisMod NM03 & PLC Xinje',
        en: 'Control-panel wiring schematic for NavisMod NM03 irrigation gateway & Xinje PLC',
      },
      specTag: 'CAD · NAVISMOD NM03',
      category: 'schematic' as const,
      lightPaperBackdrop: true,
    },
  ] satisfies GalleryItem[],
}

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'embedded',
    title: {
      vi: 'Nhúng & Phần cứng',
      en: 'Embedded & Hardware',
    },
    skills: [
      { label: { vi: 'C/C++', en: 'C/C++' } },
      { label: { vi: 'ESP32 / ESP32-S3', en: 'ESP32 / ESP32-S3' } },
      { label: { vi: 'STM32', en: 'STM32' } },
      { label: { vi: 'Raspberry Pi', en: 'Raspberry Pi' } },
      { label: { vi: 'FreeRTOS', en: 'FreeRTOS' } },
      { label: { vi: 'PlatformIO / ESP-IDF', en: 'PlatformIO / ESP-IDF' } },
      { label: { vi: 'GPIO / Timer / PWM / ADC', en: 'GPIO / Timer / PWM / ADC' } },
      { label: { vi: 'I2C / SPI / UART / I2S', en: 'I2C / SPI / UART / I2S' } },
      { label: { vi: 'Altium Designer', en: 'Altium Designer' } },
      { label: { vi: 'KiCad', en: 'KiCad' }, isBasic: true },
    ],
  },
  {
    id: 'industrial',
    title: {
      vi: 'IoT Công nghiệp',
      en: 'Industrial IoT',
    },
    skills: [
      {
        label: {
          vi: 'PLC Xinje (đấu nối & nạp chương trình)',
          en: 'PLC Xinje (wiring & program upload)',
        },
      },
      { label: { vi: 'RS485 / Modbus', en: 'RS485 / Modbus' }, isBasic: true },
      { label: { vi: 'Biến tần KAMAN', en: 'KAMAN VFD / Inverter' } },
      { label: { vi: 'Gateway IoT (NavisMod)', en: 'IoT Gateway (NavisMod)' } },
      { label: { vi: 'Zigbee', en: 'Zigbee' } },
      {
        label: {
          vi: 'Đọc sơ đồ & đấu nối tủ điện',
          en: 'Schematic reading & control-panel wiring',
        },
      },
    ],
  },
  {
    id: 'mobile-cloud',
    title: {
      vi: 'Di động, Web & Cloud',
      en: 'Mobile, Web & Cloud',
    },
    skills: [
      {
        label: {
          vi: 'Android (Java, Kotlin, Jetpack Compose)',
          en: 'Android (Java, Kotlin, Jetpack Compose)',
        },
      },
      { label: { vi: 'Firebase', en: 'Firebase' } },
      { label: { vi: 'REST API', en: 'REST API' } },
      { label: { vi: 'WebSocket', en: 'WebSocket' } },
      { label: { vi: 'MQTT', en: 'MQTT' } },
      { label: { vi: 'Node.js', en: 'Node.js' } },
      { label: { vi: 'PostgreSQL', en: 'PostgreSQL' } },
      { label: { vi: 'React / TypeScript', en: 'React / TypeScript' }, isBasic: true },
      { label: { vi: 'Node-RED', en: 'Node-RED' } },
      { label: { vi: 'FastAPI', en: 'FastAPI' } },
    ],
  },
  {
    id: 'ai-tools',
    title: {
      vi: 'AI, Robotics & Công cụ',
      en: 'AI, Robotics & Tools',
    },
    skills: [
      { label: { vi: 'Python', en: 'Python' } },
      { label: { vi: 'NumPy', en: 'NumPy' } },
      { label: { vi: 'TinyML / Edge Impulse', en: 'TinyML / Edge Impulse' } },
      { label: { vi: 'ROS2 / Gazebo', en: 'ROS2 / Gazebo' } },
      { label: { vi: 'Git / GitHub', en: 'Git / GitHub' } },
      { label: { vi: 'Linux', en: 'Linux' } },
      {
        label: {
          vi: 'Đồng hồ đo thông mạch',
          en: 'Multimeter & continuity testing',
        },
      },
      {
        label: {
          vi: 'Tiếng Anh (đọc hiểu datasheet & tài liệu kỹ thuật)',
          en: 'English (datasheet & technical documentation reading)',
        },
      },
    ],
  },
]

export const EDUCATION = {
  university: {
    vi: 'Trường Đại học Công nghiệp TP.HCM (IUH)',
    en: 'Industrial University of Ho Chi Minh City (IUH)',
  },
  degreeLine: {
    vi: 'Kỹ sư IoT và Trí tuệ nhân tạo ứng dụng · Khoa Công nghệ Điện tử · Dự kiến tốt nghiệp 2027',
    en: 'Engineer in IoT & Applied AI · Faculty of Electronics Technology · Expected Graduation 2027',
  },
  thesis: {
    label: {
      vi: 'Khóa luận tốt nghiệp',
      en: 'Graduation Thesis',
    },
    title: {
      vi: 'Shcare — Hệ thống Ống nghe Điện tử Thông minh',
      en: 'Shcare — Smart Digital Stethoscope & Remote Monitoring System',
    },
  },
  languages: {
    label: { vi: 'Ngoại ngữ', en: 'Languages' },
    text: {
      vi: 'Tiếng Việt (Bản ngữ) · Tiếng Anh (Đọc hiểu datasheet, tài liệu kỹ thuật & viết email cơ bản)',
      en: 'Vietnamese (Native) · English (Datasheet & technical documentation reading, basic email communication)',
    },
  },
  activities: [
    {
      period: { vi: '2023 – 2024', en: '2023 – 2024' },
      title: {
        vi: 'Thành viên Ban Truyền Thông Đoàn Khoa Công Nghệ Điện Tử IUH',
        en: 'Member, Media Committee — Faculty of Electronics Technology Youth Union (IUH)',
      },
    },
    {
      period: { vi: '2022 – 2023', en: '2022 – 2023' },
      title: {
        vi: 'Cộng tác viên sự kiện học thuật Khoa',
        en: 'Volunteer Collaborator for Faculty Academic Events',
      },
    },
    {
      period: { vi: '2024 – Hiện tại', en: '2024 – Present' },
      title: {
        vi: 'Tham gia Workshop IoT & AI',
        en: 'Participant in specialized IoT & AI Technical Workshops',
      },
    },
  ] satisfies ActivityItem[],
} as const

export const UI_COPY = {
  skipToContent: { vi: 'Chuyển tới nội dung chính', en: 'Skip to main content' },
  basicTag: { vi: 'Cơ bản', en: 'Basic' },
  copyEmail: { vi: 'Sao chép Email', en: 'Copy Email' },
  copyPhone: { vi: 'Sao chép SĐT', en: 'Copy Phone' },
  copied: { vi: 'Đã sao chép', en: 'Copied' },
  copiedEmailToast: {
    vi: 'Đã sao chép email: nguyengiabao100624@gmail.com',
    en: 'Copied email: nguyengiabao100624@gmail.com',
  },
  copiedPhoneToast: {
    vi: 'Đã sao chép số điện thoại: 0986 002 210',
    en: 'Copied phone number: +84 986 002 210',
  },
  exploreShcare: { vi: 'Xem đồ án Shcare', en: 'Explore Shcare' },
  inspectZoom: { vi: 'Phóng to', en: 'Zoom' },
  readFullCaseStudy: {
    vi: 'Đọc chi tiết kiến trúc & bài học kỹ thuật',
    en: 'Read Full Case Study',
  },
  openCaseStudyShort: { vi: 'Chi tiết', en: 'Case Study' },
  closeModal: { vi: 'Đóng', en: 'Close' },
  caseStudyProblem: { vi: 'Bài toán kỹ thuật', en: 'Problem' },
  caseStudyArchitecture: { vi: 'Kiến trúc hệ thống', en: 'Architecture' },
  caseStudyBuilt: { vi: 'Những phần trực tiếp triển khai', en: 'What I Built' },
  caseStudyLearnings: { vi: 'Bài học kỹ thuật thực tế', en: 'Honest Learnings' },
  caseStudyDrawings: {
    vi: 'Sơ đồ khối & Bản vẽ kích thước CAD',
    en: 'Hardware Block Diagram & CAD Dimensions',
  },
  sectionSecondaryPill: {
    vi: '02 · Dự án kỹ thuật & Phần mềm thực chiến',
    en: '02 · Engineering & Applied Systems Projects',
  },
  sectionSecondaryHeading: {
    vi: 'Dự án kỹ thuật & Sản phẩm cá nhân',
    en: 'Hands-on Engineering & Personal Systems',
  },
  sectionSecondarySub: {
    vi: 'Từ thiết bị đeo FreeRTOS, thuật toán bầy robot ROS2 đến engine âm thanh WASAPI Bit-Perfect và thị giác AI biên WebGL2.',
    en: 'From FreeRTOS wearables and ROS2 swarm algorithms to a WASAPI Bit-Perfect audio DSP engine and on-device WebGL2 Face AR.',
  },
  projectFilterAll: { vi: 'Tất cả', en: 'All Projects' },
  projectFilterIot: { vi: 'Nhúng & IoT', en: 'Embedded & IoT' },
  projectFilterDsp: { vi: 'DSP & Hệ thống', en: 'Audio DSP & Systems' },
  projectFilterAi: { vi: 'AI & Thị giác', en: 'AI, Vision & Robotics' },
  sectionInternshipPill: {
    vi: '03 · Kinh nghiệm thực tế công nghiệp',
    en: '03 · Industrial Field Experience',
  },
  sectionInternshipHeading: {
    vi: 'Thực tập sinh Kỹ thuật AIoT — Công ty Cổ phần Công nghệ IoT Đại Việt',
    en: 'AIoT Engineering Intern — Dai Viet IoT Technology JSC',
  },
  sectionInternshipSub: {
    vi: 'Trực tiếp lắp ráp tủ điện điều khiển, đấu nối PLC/biến tần, nạp firmware Gateway và xử lý sự cố hiện trường.',
    en: 'Hands-on industrial control panel assembly, PLC/VFD wiring, gateway firmware flashing, and on-site troubleshooting.',
  },
  fieldGalleryTitle: {
    vi: 'Ảnh hiện trường & Sơ đồ đấu nối tủ điện',
    en: 'Field Photographs & Control-Panel Schematics',
  },
  galleryFilterAll: { vi: 'Tất cả', en: 'All' },
  sectionSkillsPill: {
    vi: '04 · Năng lực & Học vấn',
    en: '04 · Competencies & Background',
  },
  sectionSkillsHeading: {
    vi: 'Kỹ năng kỹ thuật, Học vấn & Mục tiêu',
    en: 'Technical Skills, Education & Objectives',
  },
  sectionSkillsSub: {
    vi: 'Nền tảng kỹ thuật phần cứng – phần mềm có hệ thống tại IUH cùng lộ trình phát triển SMART.',
    en: 'Structured engineering capabilities, IUH academic foundation, and SMART career development roadmap.',
  },
  skillsHonestyNote: {
    vi: 'Viền nét đứt đánh dấu trung thực các công cụ đang ở mức Cơ bản.',
    en: 'Dashed optical rims transparently denote tools currently at Basic level.',
  },
  educationCardHeading: {
    vi: 'Học vấn & Hoạt động',
    en: 'Education & Activities',
  },
  objectivesCardHeading: {
    vi: 'Mục tiêu nghề nghiệp (SMART)',
    en: 'Career Objectives (SMART)',
  },
  activitiesHeading: { vi: 'Hoạt động', en: 'Activities' },
  sectionContactPill: {
    vi: '05 · Kết nối & Hồ sơ CV',
    en: '05 · Connection & Deliverables',
  },
  contactAvailablePill: {
    vi: 'Sẵn sàng làm việc tại TP. Hồ Chí Minh',
    en: 'Available in Ho Chi Minh City',
  },
  sectionContactHeading: {
    vi: 'Cùng kết nối và xây dựng những hệ thống nhúng tin cậy.',
    en: "Let's connect & build reliable connected systems together.",
  },
  sectionContactSub: {
    vi: 'Đang tìm kiếm cơ hội Thực tập sinh có trợ cấp hoặc Fresher Embedded / IoT / AIoT — sẵn sàng học hỏi và đóng góp từ ngày đầu.',
    en: 'Open to paid Internship or Fresher Embedded / IoT / AIoT roles — ready to learn, collaborate, and contribute from day one.',
  },
  backToTop: { vi: 'Về đầu trang', en: 'Back to top' },
  zoomReset: { vi: 'Đặt lại 100%', en: 'Reset 100%' },
  closeLightbox: { vi: 'Đóng hộp xem ảnh', en: 'Close lightbox' },
  prevPhoto: { vi: 'Ảnh trước', en: 'Previous photo' },
  nextPhoto: { vi: 'Ảnh tiếp theo', en: 'Next photo' },
  toggleThemeLight: { vi: 'Chuyển sang giao diện sáng', en: 'Switch to light mode' },
  toggleThemeDark: { vi: 'Chuyển sang giao diện tối', en: 'Switch to dark mode' },
} as const
