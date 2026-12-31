# Spec Delta

## Purpose

Provides operators with a structured, VS Code–style settings modal and clear separation between worship operations and system settings while keeping internal daemon JSON persistence intact.

## ADDED Requirements

### Requirement: Structured settings modal replaces raw JSON editing
The operator UI SHALL provide a searchable, category-navigated Settings modal using native Cordis UI primitives and SHALL NOT expose a Monaco editor or raw JSON/JSONC text editor for `settings.json` or `keybindings.json`.

#### Scenario: Opening settings displays categorized form controls
- **WHEN** the operator opens Settings from `Ferramentas`, a pinned slot, or Spotlight
- **THEN** the dialog displays a left category sidebar and a searchable right pane with structured controls for active app preferences and no raw JSON editor

#### Scenario: Filtering settings narrows visible options
- **WHEN** the operator enters a search query in the Settings modal
- **THEN** only matching settings and categories remain visible, and clearing the query restores the full list

#### Scenario: Internal JSON persistence continues to function
- **WHEN** the operator updates a preference in the Settings modal
- **THEN** the change is persisted to the daemon's internal `settings.json` via the structured settings API and survives a daemon restart

### Requirement: No editor-only preferences remain exposed
The system SHALL remove Monaco editor-only preferences (`fontSize`, `tabSize`, `autoFormatOnPaste`, `errorLens`) from settings schemas and UI forms.

#### Scenario: Settings schema excludes legacy editor preferences
- **WHEN** the operator or daemon loads settings defaults or validates settings updates
- **THEN** editor-specific formatting fields are absent from the structured settings UI and default schema

### Requirement: Operations and settings are cleanly separated in navigation
`Ferramentas` and Spotlight SHALL distinguish day-to-day operational tools from app/system settings and utilities so operators can locate worship actions without wading through configuration items.

#### Scenario: Tools menu groups operations separately from settings and system actions
- **WHEN** the operator opens `Ferramentas` or searches Spotlight
- **THEN** worship operation actions appear in their dedicated section while Settings, Keybindings, Diagnostics, and system utilities appear in the system/settings section
