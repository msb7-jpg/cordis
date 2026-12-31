# Spec Delta

## Purpose

Keeps projector slide updates immediate and predictable by removing configurable text/media slide transition presets and their editor interface.

## ADDED Requirements

### Requirement: Projection theme modal excludes transitions tab
The `Tema da Projeção` modal SHALL NOT include a `Transições` tab, transition preset pickers, duration sliders, or transition test controls.

#### Scenario: Opening projection theme shows only active theme tabs
- **WHEN** the operator opens `Tema da Projeção`
- **THEN** only `Fundos` and `Tipografia` tabs are displayed

### Requirement: Projector updates slides directly without transition presets
The projector output SHALL render slide and media changes immediately without applying configurable `textTransition` or `mediaTransition` presets or durations.

#### Scenario: Switching slides renders the next foreground immediately
- **WHEN** the operator advances from one slide or media item to another
- **THEN** the projector updates the displayed content directly with no configurable slide transition preset animation

### Requirement: FSM state transitions remain unchanged
Removing visual slide transitions SHALL NOT alter pure FSM slide-index navigation behavior (`NAV_NEXT`, `NAV_PREV`, `NAV_GOTO`).

#### Scenario: Navigating slides clamps indices identically
- **WHEN** the daemon dispatches `NAV_NEXT`, `NAV_PREV`, or `NAV_GOTO`
- **THEN** the FSM updates active slide index, version, and timestamp identically to prior behavior
