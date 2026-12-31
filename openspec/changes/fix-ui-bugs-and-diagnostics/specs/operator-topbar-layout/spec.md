# Spec Delta

## Purpose

Ensures the operator top bar stays legible and collision-free down to the minimum supported desktop window width (`1024px`) even when optional timer, stage status pills, update button, and native window controls are visible.

## ADDED Requirements

### Requirement: Top bar timer and search bar never collide at narrow desktop widths
At viewport widths down to `1024px`, the right-side controls group (including the elapsed clock timer, monitor status, stage pills, tools button, and native window controls) SHALL NOT overlap or collide with the center `Ctrl K` search bar.

#### Scenario: Resizing window to 1024px keeps timer separated from search bar
- **WHEN** the operator window is resized to `1024px` wide with elapsed clock, stage status pills, and native window controls visible
- **THEN** the elapsed clock remains fully separated from the center search bar with no overlapping text, clipping into adjacent columns, or horizontal page overflow

#### Scenario: Wide viewport preserves balanced three-column layout
- **WHEN** the operator window is `1280px` or wider
- **THEN** all top bar controls display cleanly with the search bar centered and balanced spacing on both sides
