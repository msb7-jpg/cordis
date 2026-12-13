# ADR 0001: Vertical Slice Monorepo on Bun + SQLite WAL + JSON/Zod v4

- **Status:** Accepted
- **Date:** 2026-12-13

## Context
Legacy Holyrics coupled Java Swing UI, XML/proprietary files, and domain logic into monolithic classes. LumenLite needs fast startup, instant full-text lyric/Bible search, strict schema validation, and clear domain boundaries across 12 functional areas.

## Decision
Organize `new-holyrics/` as a Bun workspace monorepo using **Vertical Slices** (`slices/<domain>/{contracts,daemon,ui}`), with:
- **SQLite WAL + FTS5** (`bun:sqlite`) for indexed searchable libraries (`songs`, `bibles`).
- **Strict JSON + Zod v4** (zero YAML) with atomic `.tmp` → `renameSync` writes for single-document stores (`culto.json`, `automation.json`, `keybindings.json`, `media-playlists.json`, etc.).
- **Thin orchestrator apps** (`apps/daemon`, `apps/ui`, `apps/broadcast`) composing slices and `@lumen/core`.

## Consequences
- Every feature is self-contained with explicit contract, daemon, and UI boundaries enforced by `eslint-plugin-boundaries`.
- Zero external database server or migration runtime is required for local church booth deployment.
