# Spec Delta

## Purpose

Provides three distinct, standalone modals for Stage/Messages (`Palco & Recados`), Timer (`Cronômetro`), and Alerts (`Alertas`) so operators open the exact tool they requested without a shared tab switcher.

## ADDED Requirements

### Requirement: Three independent stage modals without top switcher
The operator UI SHALL expose `Palco & Recados`, `Cronômetro`, and `Alertas` as three separate modal dialogs, and NONE of these modals SHALL render a top switcher toggling between the other two.

#### Scenario: Opening Palco & Recados shows only stage message controls
- **WHEN** the operator opens `Palco & Recados` from `Ferramentas`, a TopBar slot, the active status pill, or Spotlight
- **THEN** a standalone `Palco & Recados` dialog opens with only stage message controls and no tabs for `Cronômetro` or `Alertas`

#### Scenario: Opening Cronômetro shows only timer controls
- **WHEN** the operator opens `Cronômetro` from any entry point
- **THEN** a standalone `Cronômetro` dialog opens with only timer controls and no tabs for `Palco` or `Alertas`

#### Scenario: Opening Alertas shows only alert controls
- **WHEN** the operator opens `Alertas` from any entry point
- **THEN** a standalone `Alertas` dialog opens with only alert composition and queue controls and no tabs for `Palco` or `Cronômetro`

### Requirement: Existing stage actions and active status pills remain functional
Each standalone modal SHALL preserve all existing stage mutations, queue state, and TopBar active-state indicators.

#### Scenario: Clicking an active status pill opens its matching standalone modal
- **WHEN** a timer, stage message, or alert is active and the operator clicks its TopBar status pill
- **THEN** only the corresponding standalone modal opens
