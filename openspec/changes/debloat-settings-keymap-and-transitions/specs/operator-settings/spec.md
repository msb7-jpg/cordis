# Spec Delta

## Purpose

Keeps operator configuration simple inside `Ferramentas` by removing Monaco and raw JSON editing without introducing a premature Settings modal, while keeping internal daemon JSON/JSONC persistence intact.

## ADDED Requirements

### Requirement: No raw JSON editor or dedicated settings modal is exposed in the operator UI
The operator UI SHALL NOT expose a Monaco editor, raw JSON/JSONC text editor for `settings.json` or `keybindings.json`, or a dedicated `SettingsModal`. Existing headless preferences remain persisted in the daemon's internal `settings.json` (accessible via CLI or direct file editing) until a unified Settings modal is warranted.

#### Scenario: Ferramentas excludes Configurações (JSON)
- **WHEN** the operator opens `Ferramentas`, customizes pinned TopBar slots, or searches Spotlight
- **THEN** no `Configurações (JSON)` or `SettingsModal` entry is shown, and no Monaco/raw JSON editor can be opened from the UI

#### Scenario: Internal JSON persistence continues to function
- **WHEN** the daemon reads or updates `settings.json` via structured API endpoints (e.g. TopBar slots, theme, projector, CLI) or CLI commands
- **THEN** the change is persisted to the daemon's internal `settings.json` and survives a daemon restart

#### Scenario: Legacy settings.json files remain loadable
- **WHEN** an existing `settings.json` contains legacy `editor`, `disableProjectorTransitions`, `textTransition*`/`mediaTransition*` keys, or `"settings"` in `topbar.slots`
- **THEN** the daemon loads the file safely without failing validation, stripping removed keys and omitting `"settings"` from `topbar.slots`

### Requirement: No editor-only preferences remain exposed
The system SHALL remove Monaco editor-only preferences (`fontSize`, `tabSize`, `autoFormatOnPaste`, `errorLens`) from settings schemas and defaults.

#### Scenario: Settings schema excludes legacy editor preferences
- **WHEN** the operator or daemon loads settings defaults or validates settings updates
- **THEN** editor-specific formatting fields are absent from the settings schema and defaults

### Requirement: Operations and settings are cleanly separated in navigation
`Ferramentas` and Spotlight SHALL distinguish day-to-day operational tools from app/system tools and utilities so operators can locate worship actions without wading through configuration clutter.

#### Scenario: Tools menu groups operations separately from system tools
- **WHEN** the operator opens `Ferramentas` or searches Spotlight
- **THEN** worship operation actions appear in `Operação & Apoio` while Keybindings, Automations, CLI, Import, Trash, Diagnostics, and Guide appear in `Configurações & Sistema`
