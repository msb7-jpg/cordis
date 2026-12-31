# Spec Delta

## Purpose

Define a descoberta automática e o reprocessamento idempotente de apresentações `.pptx` e `.pdf` adicionadas manualmente em `assets/media/files/`, garantindo que tanto arquivos novos quanto decks existentes sem miniaturas sejam processados.

## ADDED Requirements

### Requirement: Disk scan registers new decks added via file explorer
Scanning `assets/media/files/` MUST discover and register any untracked `.pptx` or `.pdf` file (including nested folders) and generate slide preview images when a compatible rendering engine is available.

#### Scenario: User copies a new PPTX into assets/media/files
- **WHEN** a new `.pptx` file is placed in `assets/media/files/` (or a subfolder) and a rescan or daemon startup occurs
- **THEN** the daemon extracts metadata, registers the deck preserving its relative folder path, and renders slide images in place

### Requirement: Disk rescan reprocesses existing decks missing rendered previews
Rescanning MUST identify already-registered decks whose source file exists on disk and that are missing rendered slide previews (no `renderedAt`, missing `imageUrl` on slides, missing rendered slide files on disk, or stuck on `text_fallback` when a real renderer is available) and re-render them.

#### Scenario: Previously added deck has no thumbnails
- **WHEN** a deck is already present in the repository with missing slide images or missing rendered files on disk and `POST /api/pptx/rescan` runs
- **THEN** the daemon re-renders its slides and updates `renderEngine`, `renderedAt`, and slide `imageUrl` values

#### Scenario: Already rendered healthy deck is skipped
- **WHEN** an already-registered deck has a valid `renderedAt`, non-fallback `renderEngine`, and all expected rendered slide files present on disk
- **THEN** the rescan skips re-rendering that deck so rescans remain fast and idempotent

### Requirement: Non-blocking startup sync for PPTX/PDF library
On daemon startup, the daemon MUST run a non-blocking scan and reprocess check for untracked or unrendered `.pptx`/`.pdf` decks in `assets/media/files/` so decks added while the app was closed are processed without requiring manual rescan clicks.

#### Scenario: Daemon starts with new or unrendered PPTX files on disk
- **WHEN** the daemon starts with untracked or unrendered `.pptx` files in `assets/media/files/`
- **THEN** the HTTP/WS server becomes ready immediately while the background scan registers and renders pending decks
