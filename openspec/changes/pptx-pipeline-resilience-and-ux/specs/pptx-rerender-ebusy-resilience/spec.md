# Spec Delta

## Purpose

Elimina colisões `EBUSY` ao preparar e limpar diretórios `.renders/<deckId>`, impede deadlocks na fila serializada, sanitiza mensagens técnicas de I/O em português e força revalidação dos motores de renderização em ações manuais.

## ADDED Requirements

### Requirement: Render directory cleanup executes exclusively inside the single serialized queue
Preparing or deleting `.renders/<deckId>` during deck ingestion, single re-render, batch re-render, or rescan MUST execute inside the single serialized render queue without nested non-reentrant queue calls.

#### Scenario: Manual re-render requested during background sync
- **WHEN** the operator triggers `POST /api/pptx/rerender` while a startup sync or rescan is actively rendering another or the same deck
- **THEN** `prepareDeckRenderDir()` waits for its turn in the serialized queue instead of deleting files concurrently, completing without `EBUSY` collisions or deadlock

### Requirement: Retried directory deletion and graceful Windows file-lock fallback
`prepareDeckRenderDir()`, `removeDeckRenderDir()`, and LibreOffice temporary directory cleanup MUST invoke `rmSync` with retry options (`maxRetries: 5`, `retryDelay: 100`). If removing the root `.renders/<deckId>` directory still fails with `EBUSY` or `EPERM`, `prepareDeckRenderDir()` MUST attempt to unlink individual child files inside it before failing.

#### Scenario: Locked directory handle on Windows
- **WHEN** an external process temporarily locks `.renders/<deckId>` during `prepareDeckRenderDir()`
- **THEN** the daemon retries removal and falls back to cleaning child files without crashing the queue

### Requirement: Friendly localized I/O errors and forced engine capability refresh
HTTP endpoints `/api/pptx/rerender` and `/api/pptx/rerender-batch` MUST map filesystem errors (`EBUSY`, `EPERM`, `EACCES`, `ENOENT`) to friendly Portuguese error messages while logging the raw technical error via `createLogger`. Explicit manual re-render, batch re-render, rescan, and capability refresh requests MUST pass `forceRefresh = true` to `detectPptxRenderCapabilities()`.

#### Scenario: Persistent EBUSY error reaches HTTP response
- **WHEN** a deck remains locked after retries during `POST /api/pptx/rerender`
- **THEN** the daemon logs the full error with structured context and returns a user-friendly Portuguese message in `{ ok: false, error }` without raw stack traces or filesystem paths

#### Scenario: LibreOffice installed while Cordis is running
- **WHEN** the operator installs LibreOffice without restarting Cordis and triggers manual re-render or rescan
- **THEN** `detectPptxRenderCapabilities(true)` detects the newly installed engine instead of returning stale cached `text_fallback`
