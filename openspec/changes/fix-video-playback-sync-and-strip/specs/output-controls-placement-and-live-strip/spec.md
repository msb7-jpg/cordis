# Spec Delta

## Purpose

Move os controles de saída `F1–F4` (variação compacta apenas com ícones) e `Sair (ESC)` para abaixo da prévia em `OutputMonitorPanel`, oculta completamente o `LiveSlideStrip` em modos sem slides (`EMPTY`, `MEDIA`, `COUNTDOWN`) e evita overflow de texto sobre miniaturas de vídeo.

## ADDED Requirements

### Requirement: Icon-only output controls and exit action live beneath the preview card
`OutputMonitorPanel` MUST render `OutputControlsToolbar` directly below the 16:9 preview card (`AspectFitFrame`) in icon-only mode (no expanded text labels or inline `<Kbd>` badges), preserving `aria-label`, `aria-pressed`, and `title` (`"${label} (${kbd})"`), plus an icon-only `Sair (ESC)` button (`CLEAR_SCREEN`, separated by a vertical hairline) when `state.mode !== 'EMPTY'`.

#### Scenario: Operator views the right column across all projection modes
- **WHEN** `OperatorView` renders in `EMPTY`, `MEDIA`, `COUNTDOWN`, or slide modes
- **THEN** the four icon-only controls (`Blackout`, `Ocultar Letra`, `Papel de Parede`, `Congelar`) appear on a single row directly beneath the 16:9 preview card inside `OutputMonitorPanel` (with `[data-tour="output-controls"]`), accompanied by the icon-only `Sair (ESC)` action whenever a stream is active

### Requirement: LiveSlideStrip is hidden for non-slide modes
`LiveSlideStrip` MUST be removed from the DOM (`return null`) whenever the interface tour live-strip step is not active and `state.mode` is not a slide-based mode (`EMPTY`, `MEDIA`, or `COUNTDOWN`). It MUST render only for `SONG`, `BIBLE`, `PPTX`, and `TEXT` without duplicating `OutputControlsToolbar`.

#### Scenario: Operator projects a fullscreen video or image
- **WHEN** `state.mode` transitions to `'MEDIA'` (or `'COUNTDOWN'` or `'EMPTY'`) and the tour demo step is inactive
- **THEN** `LiveSlideStrip` is not rendered (no synthetic `"Slide 1"` drawer, no disabled `Anterior`/`Próximo` buttons)

#### Scenario: Operator projects a song, Bible passage, PPTX, or note
- **WHEN** `state.mode` is `'SONG'`, `'BIBLE'`, `'PPTX'`, or `'TEXT'`
- **THEN** `LiveSlideStrip` renders the live slide thumbnails and slide navigation (`Anterior`, `Próximo`, `Sair`, zoom, minimizar) without duplicating `F1–F4` output controls

### Requirement: Video thumbnails in LiveSlideThumbCard never overflow raw white text
If `LiveSlideThumbCard` renders a `mode === 'MEDIA'` item (e.g. in previews or helpers), it MUST NOT overlay un-scrimmed raw white `ForegroundTextDisplay` text across the video artwork.

#### Scenario: Long video title is passed to LiveSlideThumbCard
- **WHEN** `resolveStripLiveSlides` / `LiveSlideThumbCard` receives a video `MEDIA` state with a long filename/title
- **THEN** the card displays the clean thumbnail (or truncated scrim label) with zero text overflowing outside the card bounds
