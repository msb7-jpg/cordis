# Design

## Context

See `proposal.md`. Current state from research:
- `slices/shader-studio/` contains 35 files (3,298 lines): shaders (`.vert`/`.frag`/`.glsl`), presets (`flame-presets.ts`, `volumetric-presets.ts`, `shader-presets.ts`), WebGL engine (`webgl-shader-engine.ts`, `webgl-uniform-helpers.ts`), browser `MediaRecorder` exporter (`webm-exporter.ts`), thumbnail cache, UI modal (`ShaderStudioModal.tsx`), and daemon endpoint `POST /api/shader-studio/save-webm` (`shader-studio-router.ts`).
- Only UI entrypoint: `ProjectionThemeModal.tsx` (`Criar Fundo` button).
- Only daemon wiring: `apps/daemon/src/api/router.ts` (lines 15, 66).
- Only exclusive dependency: `vite-plugin-glsl` (`^1.6.4`) in root `package.json`, referenced in `apps/ui/vite.config.ts` and `apps/ui/src/vite-env.d.ts`.
- Root-level prototype files tracked in git: `chromatic_flame_projection_studio.html` (82 KB), `cordis_motor_webgl_de_fundos_volum_tricos.html` (90 KB), and `frozen_slide_projection_card_1.tsx` (74 KB — actually transitions/freeze, not WebGL).
- Song background selection: `SongBackgroundCarousel.tsx` (124 lines) inside `SongEditorTab.tsx` fetches only `WORSHIP_BG` items, renders tiny `w-24` horizontal `aspect-video` cards with no search, no filter, and no `onError` / `useVideoThumbnailFallback` on `<img>`. `SlidePreviewCard.tsx` likewise lacks video thumbnail fallback.

## Goals / Non-Goals

**Goals:**
- Remove `shader-studio` completely from end-user UI bundle, production Vite plugins, and daemon API routes.
- Preserve every WebGL shader, preset, and prototype HTML in a clean developer-only tool (`tools/webgl-backgrounds/`) with live preview and local `.webm` + poster JPEG export.
- Produce ready-to-use bundled `.webm` loops + matching posters so end users enjoy animated backgrounds immediately with zero WebGL/recording requirements.
- Replace/upgrade `SongBackgroundCarousel` into a fast, searchable, filterable `16/9` picker with cached video thumbnails and live lyric overlay preview.

**Non-Goals:**
- Shipping a WebGL shader studio or runtime `MediaRecorder` inside the end-user Cordis app.
- Adding a server-side `ffmpeg` export dependency for end users.
- Modifying `frozen_slide_projection_card_1.tsx` into a shader — relocate it to `docs/archive/` or `docs/notes/prototypes/`.

## Decisions

1. **Developer-only tool at `tools/webgl-backgrounds/` with Storybook live preview + dev-only `vite-plugin-glsl`**:
   - *Rationale*: Keeps `vite-plugin-glsl` and all `.glsl`/`.frag`/`.vert` files intact for developers without bloating `apps/ui` builds or `apps/daemon` routes. Configure `vite-plugin-glsl` and monorepo aliases (`@cordis/core`, `@slices`, `@ui`) exclusively inside `.storybook/main.ts` (`viteFinal`) and add `../tools/webgl-backgrounds/**/*.stories.tsx` to Storybook's story glob. Developers run `bun run storybook` (`:6006`) to preview every preset live with Storybook Controls (`preset`, `exportScope: WORSHIP_BG | BIBLE_BG`, `scrimPercent`, `showTextOverlay` over `ForegroundTextDisplay`), and run a standalone local export script/action in `tools/webgl-backgrounds/` to emit deterministic `.webm` + `.jpg` poster pairs straight into the bundled backgrounds folder (no `apps/daemon` route).
   - *Alternative considered*: Keeping `slices/shader-studio/` behind a dev feature flag inside `apps/ui`. Rejected because it still keeps 35 files/3.3k lines in the app slice graph and mixes dev asset authoring with runtime operator code.

2. **Always export a matching JPEG poster alongside every `.webm`**:
   - *Rationale*: End-user machines (especially Windows) may lack `ffmpeg`, and `MediaRecorder` WebMs can lack duration metadata that makes `ffmpeg -ss 1` fail. Saving a crisp `.jpg` poster (drawn from the canvas at `t = 0.5–1.0s` right during export) guarantees instant thumbnails in `MediaGridCard`, `LiveSlideStrip`, `ThemeBackgroundPicker`, and the song picker.

3. **Keep bundled `.webm` asset sizes disciplined**:
   - *Rationale*: Use `1280×720` or controlled bitrate VP9 loops (8–12s seamless-friendly) for bundled defaults; document per-file size budget and confirm whether bundled `.webm` files live in `assets/backgrounds/` or Git LFS/release assets before committing huge binaries.

4. **Song background picker: searchable `16/9` grid modal/drawer + live lyric preview**:
   - *Rationale*: With dozens of images and `.webm` loops, a `w-24` horizontal strip does not scale. Provide a compact current-selection card in `SongEditorTab` (showing the active background behind real lyrics via `SlidePreviewCard` / `ForegroundTextDisplay`) that opens a `fixed-lg` picker modal featuring:
     - Search input (`useDebounce` from `@reactuses/core`)
     - Type filter (`SegmentedControl`: `Todos` / `Imagens` / `Vídeos`) and folder/origin filter (`WORSHIP_BG` + subfolders)
     - `16/9` thumbnail grid reusing the shared video-thumbnail fallback component
     - Hover/click preview with sample song lyric overlay before confirming selection.

## Risks / Trade-offs

- **[Risk]** Headless Chromium software WebGL rendering in `bunx storybook tools test run` can be slow or flaky → **Mitigation**: Tag live WebGL preview stories separately so routine CI/a11y story tests stay fast, while verifying shader presets/uniforms directly via `bun test tools/webgl-backgrounds` and inspecting live animation visually in `bun run storybook`.
- **[Risk]** Committing many large `1080p` `.webm` videos directly to git bloats repo size → **Mitigation**: Set a per-asset bitrate/size target (e.g. `720p`, short loop, ≤3–5 MB each) and only bundle a curated set of presets; keep the exporter tool ready to generate higher-res variants on demand.
- **[Risk]** Root-level HTML prototypes are lost if deleted blindly → **Mitigation**: Move `chromatic_flame_projection_studio.html` and `cordis_motor_webgl_de_fundos_volum_tricos.html` into `tools/webgl-backgrounds/references/` (preserving git history).
- **[Risk]** Removing `slices/shader-studio/` breaks `apps/daemon/src/api/router.ts`, `ProjectionThemeModal.tsx`, `docs/ARCHITECTURE.md`, or `shader-studio.test.ts` → **Mitigation**: Update all references and migrate relevant engine/preset tests to `tools/webgl-backgrounds/`.
