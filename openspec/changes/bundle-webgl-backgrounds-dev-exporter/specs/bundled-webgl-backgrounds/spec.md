# Spec Delta

## Purpose

Ships ready-to-use animated `.webm` backgrounds and matching poster thumbnails while keeping all WebGL shader components preserved inside a developer-only live preview and export tool rather than inside the end-user app.

## ADDED Requirements

### Requirement: End-user app excludes live shader studio UI and export endpoint
The shipped Cordis operator UI and daemon SHALL NOT include the `Criar Fundo` button, `ShaderStudioModal`, or the `POST /api/shader-studio/save-webm` endpoint.

#### Scenario: Operator builds and opens theme modal without shader studio
- **WHEN** the operator opens `Tema da Projeção` in the production app
- **THEN** no `Criar Fundo` button or WebGL shader studio modal exists in the UI bundle

### Requirement: WebGL shader library is preserved with local live preview and WebM export
All existing WebGL shader sources and presets (`chromatic-flame`, `organic-gradient`, `volumetric`, and reference HTML prototypes) SHALL remain stored in a developer-only tool supporting:
- Per-family live preview stories in Storybook (`ChromaticFlame`, `Volumetric`, `OrganicGradient`) via dev-only `vite-plugin-glsl` configuration excluded from production app builds, where each story exposes that family's **native GLSL uniforms** as interactive Controls (`argTypes`) alongside readability overlay controls (`exportScope`, `showTextOverlay`, `scrimPercent`).
- Deterministic `.webm` loop plus JPEG poster export via a repeatable Bun CLI command (`bun run backgrounds:render`) accepting preset IDs, native parameter overrides, or Storybook story URL args, baking the tuned scrim by default with an optional `--no-scrim` flag to export the un-darkened video.

#### Scenario: Developer previews and exports a preset locally
- **WHEN** a developer opens a family story in Storybook (e.g., `ChromaticFlame`, `Volumetric`, or `OrganicGradient`), selects a preset, and tunes its native parameters and `scrimPercent` over sample lyrics/verses
- **THEN** the preview updates live with that family's real shader uniforms and legibility scrim

#### Scenario: Developer renders tuned parameters to WebM via Bun CLI
- **WHEN** a developer runs `bun run backgrounds:render` with a preset ID or tuned story args
- **THEN** headless Chromium exports a matching `.webm` loop (with scrim baked by default, or un-darkened when `--no-scrim` is passed) and `.jpg` poster thumbnail ready to bundle in Cordis default backgrounds

### Requirement: Pre-rendered backgrounds work out of the box for end users
Exported `.webm` animated backgrounds and posters SHALL load in the shipped Cordis media library as normal worship backgrounds without requiring end-user WebGL recording or `ffmpeg`.

#### Scenario: Selecting a bundled WebM background projects smoothly
- **WHEN** an operator selects a bundled animated `.webm` background
- **THEN** the background plays in live preview and projector output and displays its poster thumbnail in media/slide strips
