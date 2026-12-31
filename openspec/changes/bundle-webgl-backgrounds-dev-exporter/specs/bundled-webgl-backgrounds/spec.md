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
All existing WebGL shader sources and presets (`chromatic-flame`, `organic-gradient`, `volumetric`, and reference HTML prototypes) SHALL remain stored in a developer-only tool supporting live preview (including in Storybook via dev-only `vite-plugin-glsl` configuration excluded from production app builds) and deterministic `.webm` loop plus JPEG poster export.

#### Scenario: Developer previews and exports a preset locally
- **WHEN** a developer opens the local WebGL backgrounds preview (e.g. in Storybook) and selects a preset
- **THEN** the preset renders live with configurable overlay/scrim controls and can be exported to a `.webm` loop with a matching poster JPEG ready to bundle in Cordis default backgrounds

### Requirement: Pre-rendered backgrounds work out of the box for end users
Exported `.webm` animated backgrounds and posters SHALL load in the shipped Cordis media library as normal worship backgrounds without requiring end-user WebGL recording or `ffmpeg`.

#### Scenario: Selecting a bundled WebM background projects smoothly
- **WHEN** an operator selects a bundled animated `.webm` background
- **THEN** the background plays in live preview and projector output and displays its poster thumbnail in media/slide strips
