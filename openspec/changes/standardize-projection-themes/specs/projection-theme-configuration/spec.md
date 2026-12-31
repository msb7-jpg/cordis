ote# Spec Delta

## Purpose

Standardizes projection theme configuration around clean, minimal background and typography controls without redundant preset strips or studio creation chrome.

## ADDED Requirements

### Requirement: Standardized projection theme background controls
The `Tema da Projeção` modal's `Fundos` tab SHALL present a clean, standardized set of basic controls (background grid, default/no-media option, single fallback color picker, folder open, and import) without the redundant `Presets:` color strip or `Criar Fundo` footer button.

#### Scenario: Opening Fundos tab shows uncluttered theme basics
- **WHEN** the operator opens `Tema da Projeção` on the `Fundos` tab
- **THEN** the modal displays the standardized background grid and minimal fallback color/import controls with no `Preto / Ardósia / Marinho / Índigo / Floresta / Vinho` preset bar and no `Criar Fundo` button

### Requirement: Video backgrounds render thumbnails consistently in theme picker
The theme background grid SHALL attempt to display a real poster thumbnail for video backgrounds (falling back gracefully to a video icon only if no thumbnail is available).

#### Scenario: Video background displays its cached thumbnail
- **WHEN** the `Fundos` tab renders a `.webm` or video background item with an available thumbnail
- **THEN** the card displays the thumbnail image instead of an unconditional blank film icon

### Requirement: Existing saved global themes remain compatible
Standardizing the theme modal SHALL preserve loading and saving existing `GlobalThemeConfig` backgrounds and typography settings from daemon `settings.json`.

#### Scenario: Saving theme persists selected background and typography
- **WHEN** the operator selects a background or changes typography and clicks `Salvar Tema Global`
- **THEN** the updated theme persists in `settings.json` and updates live projector output
