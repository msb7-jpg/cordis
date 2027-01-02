# Spec Delta

## Purpose

Esclarece o modo `text_fallback` para usuários não técnicos com tooltip acessível no card de apresentação, banner com copy amigável, passo a passo opcional e abertura segura do link de download do LibreOffice no navegador do sistema.

## ADDED Requirements

### Requirement: Accessible tooltip on text-fallback warning badge in PptxDeckRow
The warning indicator badge (`⚠️`) on `text_fallback` cards in `PptxDeckRow` MUST be pointer-interactive and accessible (not `pointer-events-none` or `aria-hidden="true"`) with a clear Portuguese `title` and `aria-label` rendered by the global `TooltipLayer`.

#### Scenario: Operator hovers the warning icon on a fallback deck card
- **WHEN** the operator hovers or focuses the `⚠️` badge on a `text_fallback` deck card
- **THEN** the global `TooltipLayer` displays a clear explanation that the deck is currently text-only and installing LibreOffice enables full visual slide thumbnails

### Requirement: Non-technical fallback banner with guided action and LibreOffice download link
`PptxFallbackBanner` MUST display friendly, non-technical Portuguese copy regardless of legacy technical `renderWarning` strings persisted in `data/pptx-decks.json`, reassuring the operator that slide texts already project normally and offering a `"Baixar LibreOffice"` button (`https://www.libreoffice.org/download/download-libreoffice/`), an optional concise `"Como resolver"` guide modal, and the `"Re-renderizar"` action.

#### Scenario: Operator selects a text_fallback deck with legacy technical warning stored
- **WHEN** `pptxItem.renderWarning` contains legacy strings referencing `mutool/pdftoppm` or `motor de renderização`
- **THEN** `PptxFallbackBanner` presents clear user-friendly guidance without exposing those internal technical terms

### Requirement: Safe external URL opening across Tauri desktop and web browser
Opening external download links MUST use `openExternalUrl(url)` which invokes a new Tauri Rust command `open_external_url` on desktop (validating strict `https://` scheme and registered across `lib.rs`, `build.rs`, and `capabilities/default.json` with `allow-open-external-url`) and falls back to `window.open(url, '_blank', 'noopener,noreferrer')` outside Tauri or if invoke fails.

#### Scenario: Operator clicks Baixar LibreOffice in the desktop app
- **WHEN** the operator clicks `"Baixar LibreOffice"` in Tauri
- **THEN** `open_external_url` validates the `https://` URL and opens the user's default system browser without spawning an embedded WebView popup

#### Scenario: Caller attempts to open a non-HTTPS URL via open_external_url
- **WHEN** `open_external_url` receives a URL that does not start with `https://`
- **THEN** the Rust command rejects it with an error without executing any system command
