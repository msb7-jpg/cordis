# Spec Delta

## Purpose

Garante ordenação alfabética natural (`pt-BR`) estável e determinística para apresentações e pastas na biblioteca PPTX/PDF, eliminando a alternância entre duas ordens distintas ao recarregar o aplicativo ou executar rescan.

## ADDED Requirements

### Requirement: Text-fallback decks are not needlessly re-rendered when no real engine exists
When scanning disk for decks requiring re-rendering, `deckNeedsRerender()` MUST evaluate `renderEngine === 'text_fallback'` before checking missing `imageUrl` or rendered slide files. A `text_fallback` deck that already has `renderedAt` and extracted slides MUST be skipped when no real rendering engine is available.

#### Scenario: Daemon restarts without PowerPoint or LibreOffice installed
- **WHEN** `data/pptx-decks.json` contains decks `[A, B, C]` with `renderEngine: 'text_fallback'`, valid `renderedAt`, and non-empty `slides`, and no real PPTX/PDF renderer is detected
- **THEN** the startup scan and manual rescan skip re-rendering `[A, B, C]` and preserve the deck order without re-saving them in reverse order

#### Scenario: Real rendering engine becomes available later
- **WHEN** a real renderer is detected (including after `forceRefresh`) for an existing `text_fallback` deck
- **THEN** `deckNeedsRerender()` returns `true` so the deck is queued for visual rasterization

### Requirement: Natural pt-BR deterministic ordering across scanner, repository, and UI
Decks and subfolders MUST be sorted consistently using natural, case- and accent-insensitive `pt-BR` comparison (`sensitivity: 'base', numeric: true`) with deterministic tie-breakers (`title`, then `filename`, then `id`) across `collectDeckFiles()`, `PptxRepository.listAll()`, `PptxRepository.listFolders()`, `filterPptxDecks()`, and `computeImmediateChildFolders()`.

#### Scenario: Reloading the app preserves identical order
- **WHEN** the user reloads the UI or restarts the daemon multiple times with mixed-case, accented, and numbered filenames (e.g., `"Aula 2"`, `"aula 10"`, `"Água Viva"`)
- **THEN** `PptxFilesPanel` and `GET /api/pptx` return the exact same natural `pt-BR` order every time (`"Água Viva"`, `"Aula 2"`, `"aula 10"`)
