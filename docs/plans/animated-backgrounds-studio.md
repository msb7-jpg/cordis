# Spec: Animated Backgrounds Studio (WebGL / GLSL + `.webm` Export)

> **Status:** Approved — implementation in progress.
> **Origin:** [`docs/notes/notes.md`](../notes/notes.md), `chromatic_flame_projection_studio.html`, `cordis_motor_webgl_de_fundos_volum_tricos.html`, and `docs/notes/integrating_modular_glsl_shaders_in_react_vite.md`.

---

## 1. Goals & Non-Goals

### Goals
- Dedicated vertical slice `slices/shader-studio/` with clean, modular GLSL imported via `vite-plugin-glsl` (`#include` directives, production compression, HMR).
- Three shader families in v1:
  1. **Volumétricos** (6 modes: Beam, Horizon River, Aurora, Nebula Silk, Luminous Cross, Rising Embers).
  2. **Chama Cromática** (turbulent flame field, floor reflection, rising sparks).
  3. **Gradiente Orgânico / Mesh** (multi-stop smooth animated gradient with subtle grain).
- Curated presets + clean parameter controls (colors, speed, fog/intensity, scrim) + optional lyric/verse legibility overlay on the 16:9 preview.
- Direct `.webm` loop export (`720p`/`1080p`, `8s`/`12s`/`16s`) into **Fundos de Louvor** (`WORSHIP_BG`) or **Fundos da Bíblia** (`BIBLE_BG`), with `"Aplicar como fundo agora"` option.
- Automatic fallback to daemon `ffmpeg` encoding when `MediaRecorder` lacks WebM support.
- Single active WebGL context inside the Studio modal.

### Non-Goals (v1)
- Real-time WebGL shader playback directly on `/projector` or `/broadcast` (architecture stays modular for future opt-in).
- Spawning multiple WebGL contexts for preset gallery cards.

---

## 2. GLSL Code Quality Standard
- Zero giant template strings; all shaders live in `.glsl`, `.vert`, and `.frag` files.
- No nested raw math expressions — assign each intermediate term to a clear variable (`radialFalloff`, `turbulenceOffset`, `warmCoreTint`).
- Short, single-purpose helper functions with concise descriptive comments.

---

## 3. UI Entry Points
- `Ferramentas → Estúdio de Fundos` in `OperatorTopBar` / `topbar-tool-catalog.ts`.
- `"Criar Fundo"` button inside `ProjectionThemeModal` (swaps view in place without stacking two `<Modal>` instances).
