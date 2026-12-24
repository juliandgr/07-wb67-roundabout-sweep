# Roundabout Swept Path — WB-67 Diorama

Interactive 3D geometric visualization illustrating conceptual single-lane roundabout inscribed circle diameter (`ICD`), mountable terracotta truck apron width, and steady-state tractor-trailer off-tracking for **SU-30**, **WB-40**, and **WB-67** design vehicles.

> **Disclaimer:** Conceptual educational visualization only. Not intended for roundabout geometric design, turning-template approval, construction sign-off, or PE certification. Always verify with AASHTO / NCHRP 1043 guidance and CAD swept-path software.

## Features

- **Crisp Midday Coastal Town Biome:** Bright daylight, circulating asphalt ring, terracotta brick mountable truck apron, raised central island mound with coastal pines and stone monument, 4 splitter-island approaches with crosswalks, and white clapboard corner cottages.
- **Design Vehicle Off-Tracking Kinematics:** Switch live between **`SU-30`**, **`WB-40`**, and **`WB-67`** to observe rear trailer axle off-tracking and live swept-path envelope width across the circulating ring.
- **Interactive Failure Modes:** Color-coded swept-path ribbon shifts from teal (`Clear in Lane`) → amber (`Mountable Apron Used`) → red (`Island Curb Strike`).
- **Free-Orbit Camera Views:** Smooth one-shot transitions between **Overview**, **Top Plan**, and **Apron** views that yield immediately when dragging/zooming.
- **US Customary / SI Metric Units:** Live toggle (`ft` ↔ `m`).
- **Performance & Mobile-First UX:** Cached shadow map (`shadowMap.autoUpdate = false`), capped Retina DPR (`1.5`), zero live-HUD backdrop blurs, `user-select: none`, loading screen, click-to-minimize FPS pill, single-row mobile telemetry bar, and compact bottom-sheet drawer.
- **Showcase Video Export:** Built-in `MediaRecorder` compositor (`R` shortcut or discreet footer `Rec` trigger) supporting **1:1** / **16:9** at **1080p / 2K / 4K**.

## Local Development

```bash
npm install
npm run dev
```

Build for static deployment (`base: './'`):

```bash
npm run build
npm run preview
```

## Tech Stack

- Vanilla JavaScript (ES Modules)
- [Three.js](https://threejs.org/) (`WebGLRenderer`, `OrthographicCamera`, `OrbitControls`, `PCFSoftShadowMap`, `ACESFilmicToneMapping`)
- [Vite](https://vite.dev/) (`base: './'`)
