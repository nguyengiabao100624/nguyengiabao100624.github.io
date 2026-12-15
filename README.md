# Nguyễn Gia Bảo — Engineering Portfolio (`bao.id.vn`)

Bilingual (**VI / EN**) personal engineering portfolio built with **React 19 + TypeScript + Vite + Tailwind CSS v4 + Motion**, designed in Figma Make and integrated with verified real hardware photos, Gerber Y11 PCB renders, industrial PLC wiring schematics, and Harvard ATS PDF CVs (`Nguyen_Gia_Bao_CV_VI.pdf` & `Nguyen_Gia_Bao_CV_EN.pdf`).

## Key Highlights
- **Precision Dark & Light Modes** (`Be Vietnam Pro` + `JetBrains Mono` with full Vietnamese diacritics and `tabular-nums`).
- **Flagship Shcare Showcase**: 5 real project visuals (3D-printed prototype, soldered PCB, Y11 dual-side Gerber render, 480×320 touch LCD UI, Android S1/S2 & AI screens), interactive 60fps PCG `Raw ↔ Filtered (DSP)` waveform monitor, 4-stage pipeline accordion, and Case Study Modal with hardware block diagram and CAD dimensions.
- **Featured Engineering Projects**: IoT Health Monitor & Healthy365 (interactive PPG + TinyML Fall Alert demo) and AI Maze Solver (animated 5×5 BFS shortest-path grid).
- **Industrial IoT Internship (Dai Viet IoT)**: 2 field fault callouts + gapless 6-item bento gallery with clean white paper backing for electrical CAD schematics and keyboard-accessible Lightbox (`← / → / Esc`).
- **Bilingual VI / EN Parity**: Syncs all visible copy, aria labels, modals, toasts, and both downloadable Harvard PDF CV links.
- **Custom Domain Ready**: Includes `public/CNAME` (`bao.id.vn`) and `.github/workflows/deploy-pages.yml` (`VITE_BASE_PATH: '/'`).

## Local Development & Verification
```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run qa
```

## Deploy to GitHub Pages (`bao.id.vn`)
1. Push this repository to `main` on GitHub.
2. In **Settings → Pages → Source**, select **GitHub Actions**.
3. Wait for the workflow to publish, then enter `bao.id.vn` under **Custom domain** and enable **Enforce HTTPS** after DNS records propagate at Mắt Bão.
