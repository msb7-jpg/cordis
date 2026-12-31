# Spec Delta

## Purpose

Lets operators quickly discover and search every keyboard shortcut in a clean, read-only VS Code–style modal without exposing JSON editing or custom rebinding workflows.

## ADDED Requirements

### Requirement: Keybindings modal is read-only
The operator UI SHALL display all active keyboard shortcuts in a VS Code–style modal showing action descriptions, categories, and formatted key combinations, and SHALL NOT allow editing or rebinding shortcuts from the UI.

#### Scenario: Viewing shortcuts shows formatted read-only bindings
- **WHEN** the operator opens `Atalhos de Teclado`
- **THEN** the modal lists all registered keybindings grouped or tagged by category with human-readable keycaps and no `Editar atalhos (JSON)` button or reset action

#### Scenario: Searching shortcuts filters by action or key combo
- **WHEN** the operator types an action name or key name in the Keybindings search box
- **THEN** only matching shortcuts remain listed

### Requirement: Runtime shortcut dispatch keeps working
The operator and projector views SHALL continue reading the daemon's internal keybinding map and handling all active shortcuts without any editor modal dependency.

#### Scenario: Pressing a registered shortcut triggers its action
- **WHEN** the operator presses a registered shortcut outside text inputs
- **THEN** the corresponding Cordis action executes normally
