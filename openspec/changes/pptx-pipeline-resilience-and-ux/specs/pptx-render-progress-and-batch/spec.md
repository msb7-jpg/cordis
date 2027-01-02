# Spec Delta

## Purpose

Fornece feedback em tempo real por apresentação e por slide via WebSocket (`PPTX_RENDER_PROGRESS`), torna rescan e re-renderização em lote não bloqueantes e expõe controles `"Re-renderizar Pendentes"` e `"Reprocessar Tudo"` na aba de Arquivos.

## ADDED Requirements

### Requirement: Real-time PPTX render progress broadcast with deck and slide granularity
The daemon render coordinator MUST emit `PPTX_RENDER_PROGRESS` messages on the `'screen-state'` WebSocket topic validated by `PptxRenderProgressSchema`, reporting active deck ID/title, queue count, completed/total decks, and slide progress obtained by polling generated image files in `outputDir` (~400ms) while the subprocess runs.

#### Scenario: Coordinator renders a batch of decks
- **WHEN** a batch or rescan queues multiple decks for rasterization
- **THEN** the daemon publishes `PPTX_RENDER_PROGRESS` events as each deck starts, advances `currentSlide` during rendering, finishes or fails, and clears the polling interval in `finally`

### Requirement: Non-blocking rescan and batch re-render API endpoints
`POST /api/pptx/rerender-batch` (accepting `{ mode: 'pending' | 'all' }`) and `POST /api/pptx/rescan` MUST enqueue pending renders in the background and return promptly without waiting for full subprocess rasterization, avoiding the client `8000ms` HTTP timeout.

#### Scenario: Operator triggers batch re-render for 40+ presentations
- **WHEN** the operator clicks `"Re-renderizar Pendentes"` or `"Reprocessar Tudo"` in `PptxFilesToolbar`
- **THEN** the daemon returns immediately with `{ ok: true, data: { queuedIds, total } }` while processing decks sequentially in the background and streaming `PPTX_RENDER_PROGRESS`

### Requirement: Library cards, progress bar, and toolbar reflect live render progress and refresh covers
`PptxFilesPanel` MUST display a compact progress bar above the deck grid while rendering is active (built with a reusable `Progress` primitive without inline styles in slice UI), show loading/queued states on affected `PptxDeckRow` cards, offer both `"Re-renderizar Pendentes"` and `"Reprocessar Tudo"` in `PptxFilesToolbar`, and reset `DeckCoverThumb` loaded/error state whenever `coverUrl` changes. `useOperatorToastBridge` MUST invalidate `pptxQueryKeys.all` when a deck completes or fails.

#### Scenario: Previously fallback deck finishes rendering
- **WHEN** `PPTX_RENDER_PROGRESS` reports completion for `deckId`
- **THEN** `pptxQueryKeys.all` is invalidated, `DeckCoverThumb` resets its image state for the updated `coverUrl`, and the newly rendered thumbnail fades in automatically without manual reload
