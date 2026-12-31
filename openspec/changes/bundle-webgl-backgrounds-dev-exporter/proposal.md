# Proposal

## Why

Shipping the live WebGL `ShaderStudioModal` ("Criar Fundo") inside the end-user Cordis app adds 35 files (~3,298 lines), `vite-plugin-glsl` build complexity, and a runtime `MediaRecorder` export flow that depends on user browser codec support and lacks pre-generated thumbnails. Preserving the WebGL shaders and presets as a **local developer tool** that previews them live and exports `.webm` loops to ship ready-to-use removes end-user bloat while giving churches polished animated backgrounds immediately out of the box. In parallel, songs currently use a cramped `w-24` horizontal carousel (`SongBackgroundCarousel`) with no search, filter, or video thumbnail fallback, making background selection painful as the library grows.

## What Changes

- **BREAKING** Remove the end-user `ShaderStudioModal` UI, `POST /api/shader-studio/save-webm` daemon route, and `Criar Fundo` button from the shipped Cordis app (`apps/ui`, `apps/daemon`), and remove `vite-plugin-glsl` from `apps/ui/vite.config.ts` and `apps/ui/src/vite-env.d.ts` (moving GLSL build/preview solely to the dev tool).
- Preserve all WebGL background shaders, presets, and engines (`chromatic-flame`, `organic-gradient`, `volumetric`, `flame-presets.ts`, `volumetric-presets.ts`, `shader-presets.ts`, plus reference HTML prototypes `chromatic_flame_projection_studio.html` and `cordis_motor_webgl_de_fundos_volum_tricos.html`) in a dedicated developer-only location (`tools/webgl-backgrounds/`) with:
  - Live interactive preview in **Storybook** organized as **per-family stories** (`ChromaticFlame.stories.tsx`, `Volumetric.stories.tsx`, `OrganicGradient.stories.tsx`), each exposing its own **native GLSL uniforms as grouped Storybook Controls (`argTypes`)** alongside preview-only text overlay controls (`exportScope: WORSHIP_BG | BIBLE_BG`, `showTextOverlay`, `scrimPercent`) behind real `ForegroundTextDisplay` lyrics/verses so reading comfort can be tuned interactively.
  - Repeatable **Bun CLI exporter** (`bun run backgrounds:render`, backed by `tools/webgl-backgrounds/render-webm.ts` using Playwright) that renders any preset or tuned Storybook args into a deterministic `.webm` loop + matching poster JPEG pair at any time. Scrim darkening is **baked into the `.webm` by default**, with an optional `--no-scrim` flag to export the un-darkened video.
- Archive or relocate root-level prototype `frozen_slide_projection_card_1.tsx` (which is a transitions/freeze prototype, not WebGL) out of repo root so root stays clean.
- Redesign/improve the **song background selector** (addressing the post-`v0.5.0-beta.8` investigation note): replace or enhance the cramped `w-24` `SongBackgroundCarousel` with a searchable, filterable (image/video, folder/origin) `16/9` visual picker using `MediaThumbCard` / cached video thumbnails and a live lyrics overlay preview (`ForegroundTextDisplay` / `SlidePreviewCard`) before applying `defaultBackground` to a song.

## Capabilities

### New Capabilities
- `bundled-webgl-backgrounds`: Developer-only WebGL background library, live preview tool, and deterministic `.webm` + poster export pipeline producing ready-to-ship animated backgrounds without runtime shader studio bloat in the end-user app.
- `song-background-selection`: Searchable, filterable visual background picker for songs with cached video/image thumbnails and live text-overlay preview.

### Modified Capabilities
<!-- None — no existing specs under openspec/specs/. -->

## Impact

- **Removed from shipped app**: `slices/shader-studio/` UI/daemon wiring from `apps/daemon/src/api/router.ts`, `ProjectionThemeModal.tsx`, `apps/ui/vite.config.ts`, `apps/ui/src/vite-env.d.ts`; `vite-plugin-glsl` moves out of production UI build.
- **New dev tooling**: `tools/webgl-backgrounds/` hosting moved shaders/presets, per-family Storybook preview stories (`ChromaticFlame.stories.tsx`, `Volumetric.stories.tsx`, `OrganicGradient.stories.tsx` consuming `ShaderCanvasStage` with native `argTypes` Controls), and `render-webm.ts` (`bun run backgrounds:render` in `package.json`). `.storybook/main.ts` already configures dev-only `vite-plugin-glsl`, Tailwind, React, and monorepo aliases, so it only needs the `../tools/webgl-backgrounds/**/*.stories.tsx` story glob (keeping `apps/ui/vite.config.ts` clean).
- **Song UI**: `slices/songs/ui/components/SongBackgroundCarousel.tsx`, `slices/songs/ui/components/SongEditorTab.tsx`, `slices/songs/ui/hooks/useSongImporterController.ts`, `slices/navigation/ui/components/SlidePreviewCard.tsx`.
- **Assets**: Bundled `.webm` loops + JPEG posters committed/packaged in the app's default media backgrounds folder (confirming size budget in `design.md`).
- **Docs**: `docs/ARCHITECTURE.md` (removes `shader-studio` vertical slice, documents dev background exporter), `docs/FLOWS.md`.
