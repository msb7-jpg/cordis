# Tasks

## 1. Move WebGL Shader Library to Developer-Only Tool

- [ ] 1.1 Create `tools/webgl-backgrounds/` preserving all shaders (`.vert`/`.frag`/`.glsl`), presets (`flame-presets.ts`, `volumetric-presets.ts`, `shader-presets.ts`), WebGL engine (`webgl-shader-engine.ts`, `webgl-uniform-helpers.ts`), thumbnail cache, and root reference prototypes (`chromatic_flame_projection_studio.html`, `cordis_motor_webgl_de_fundos_volum_tricos.html` moved to `references/`); relocate `frozen_slide_projection_card_1.tsx` out of repo root into `docs/notes/prototypes/`; verify all shader files exist and git history is preserved
- [ ] 1.2 Wire dev live preview in Storybook (`tools/webgl-backgrounds/*.stories.tsx` consuming `ShaderCanvasStage` with Controls for preset, `exportScope`, `scrimPercent`, and `showTextOverlay`) by adding dev-only `vite-plugin-glsl`, monorepo aliases, and the `tools/webgl-backgrounds/**/*.stories.tsx` glob in `.storybook/main.ts` (`viteFinal`, keeping `apps/ui/vite.config.ts` clean), plus a standalone local `.webm` + `.jpg` poster export script/action in `tools/webgl-backgrounds/`; verify presets render live in `bun run storybook` and export a valid `.webm` + `.jpg` pair locally (tag WebGL stories separately if headless Chromium software WebGL slows `bunx storybook tools test run`)
- [ ] 1.3 Migrate `slices/shader-studio/__tests__/shader-studio.test.ts` to test the relocated preset/engine modules and verify tests pass via `bun test tools/webgl-backgrounds`

## 2. Remove Shader Studio from End-User App

- [ ] 2.1 Remove `ShaderStudioModal` mount and `Criar Fundo` button from `slices/navigation/ui/components/ProjectionThemeModal.tsx`, remove `handleShaderStudioRoutes` from `apps/daemon/src/api/router.ts`, delete `slices/shader-studio/`, and remove `vite-plugin-glsl` from `apps/ui/vite.config.ts` and `apps/ui/src/vite-env.d.ts`; verify `bun run build` succeeds without `vite-plugin-glsl` in the app UI build and `bun run analyze` reports zero dead references

## 3. Bundle Pre-Rendered `.webm` Backgrounds & Upgrade Song Background Picker

- [ ] 3.1 Confirm bundled background directory & per-file size budget (`<= 3–5 MB`, `720p` short loops), export curated presets as `.webm` + `.jpg` posters into the bundled assets folder, and verify they appear with thumbnails in Cordis media library without `ffmpeg`
- [ ] 3.2 Upgrade song background selection (`slices/songs/ui/components/SongBackgroundCarousel.tsx`, `SongEditorTab.tsx`, `useSongImporterController.ts`, `SlidePreviewCard.tsx`) to offer a searchable (`useDebounce` from `@reactuses/core`), type/folder-filterable `16/9` picker modal with shared video-thumbnail fallback and live lyric overlay preview before saving `defaultBackground`; add unit tests verifying search, type filter, and video fallback (`bun test slices/songs`)

## 4. Docs & Verification

- [ ] 4.1 Update `docs/ARCHITECTURE.md` (remove `shader-studio` vertical slice, document `tools/webgl-backgrounds/` exporter) and `docs/FLOWS.md`; verify `make check` exits `0`

## Workflow follow-up

- Complete the separate `setup-storybook-workflow` change first (so `.storybook/preview.tsx`, global CSS, `MotionProvider`, and monorepo aliases are ready before adding WebGL preview stories).
- Archive the change after implementation and review pass.
