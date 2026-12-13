# ADR 0004: Zero-Overlap Mechanical Gates & Typed String Comparison

- **Status:** Accepted
- **Date:** 2026-12-13

## Context
Conventions alone drift over time into god files (>500 lines), cross-layer imports, untyped string comparisons, dead code, and formatting noise. Overlapping linter rules also slow down verification.

## Decision
Enforce a single `make check` Definition of Done with **zero-overlap responsibilities**:
- **`tsc --noEmit`** (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`): types & unused symbols.
- **`biome format`**: code formatting only (`linter.enabled: false`).
- **`eslint`**: `id-length >= 3`, `max-lines` (`120`/`200`/`300`), `boundaries`, `react-hooks`, Preact Signals import restrictions, `jsdoc`/`tsdoc`, `no-explicit-any`, `component-exports/only-component-and-props`, and `no-untyped-string-comparison`.
- **`fallow`**: `dead-code`, `dupes`, and cyclomatic (`<= 15`), cognitive (`<= 20`), and CRAP (`<= 100`) health.
- **`bun test`** + Playwright WCAG 2.1 A/AA (`@axe-core/playwright`).

## Consequences
- Every architectural rule in `GEMINI.md` and `docs/PATTERNS.md` is mechanically verified on every change.
- Component files stay lean, modular, and strictly typed.
