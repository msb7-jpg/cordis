# System Architecture — LumenLite (`new-holyrics`)

High-level architecture, runtime topology, vertical slice map, and persistence boundaries for LumenLite.

---

## 1. Runtime Topology

LumenLite is a **local-first, single-machine live projection system** (with optional LAN remote control and OBS broadcast overlay):

```mermaid
flowchart LR
    OP["Operator UI (React 19 / Tauri :3000)"] -- "HTTP (Ky + Zod)" --> API["Bun Daemon HTTP API (:4040)"]
    OP <-- "WebSocket (/ws screen-state)" --> WS["Daemon WS Pub/Sub"]
    PRJ["Projector Window (/projector)"] <-- "WebSocket" --> WS
    STG["Stage Display (/stage)"] <-- "WebSocket" --> WS
    REM["LAN Remotes (/remote, /preacher)"] <-- "HTTP + WS" --> API
    OBS["Broadcast Overlay (:5174)"] <-- "WebSocket" --> WS
    API --> FSM["FsmEngine (@lumen/core)"]
    FSM --> WS
    API --> DB["SQLite WAL + FTS5 (lumen.db)"]
    API --> JSON["Atomic JSON Stores (data/*.json)"]
    API --> DAG["Automation DAG Runner (OBS/HTTP)"]
```

---

## 2. Monorepo Workspace Map (`new-holyrics/`)

| Workspace / Directory | Role | Runtime |
| --- | --- | --- |
| `packages/core` | Pure FSM reducer/engine, EventBus, Pino logger (`createLogger`), shared types | Isomorphic (Bun + Browser) |
| `packages/eslint-plugin-component-exports` | Local ESLint plugin enforcing component-only exports in `.tsx` files | Dev / Lint |
| `packages/eslint-plugin-no-untyped-string-comparison` | Local ESLint plugin banning untyped string comparisons via `ts.TypeChecker` | Dev / Lint |
| `apps/daemon` | Bun HTTP server (`:4040`), WebSocket hub, SQLite client, CLI (`lumen`) | Bun |
| `apps/ui` | Operator Console, Projector, Stage, Remotes (Vite + React 19 + Tauri v2) | Browser / Tauri |
| `apps/broadcast` | Standalone transparent lower-third / OBS Browser Source overlay (`:5174`) | Browser / OBS |

---

## 3. Vertical Slices (`new-holyrics/slices/`)

Each slice encapsulates `contracts/` (Zod v4 schemas), `daemon/` (persistence & routes), and `ui/` (components, hooks, queries, services):

| Slice | Domain Responsibility | Persistence |
| --- | --- | --- |
| `songs` | Song library, FTS5 search, Vagalume import, song history | SQLite (`songs`, `songs_fts`, `song_history`) |
| `bible` | Bible `.bib` ingestion, version management, reference lookup, `/api/bible/books`, `/chapter`, progressive `/suggest`, FTS5 search | SQLite (`bibles`, `bible_books`, `bible_verses`, `bible_verses_fts`) |
| `liturgy` | Service schedule (`Roteiro Litúrgico`), item ordering, quick presentation | JSON (`culto.json`) |
| `media` | Service media (`images/`, `videos/`, `audios/`), isolated theme backgrounds (`backgrounds/worship/`, `backgrounds/bible/`), playlists, playback store, EQ | Filesystem (`assets/media/`) + JSON (`media-playlists.json`) |
| `pptx` | Native OpenXML metadata extraction, convert-once rasterization (`PowerPoint COM` / `LibreOffice + PDF rasterizer`), HTTP slide serving (`/api/pptx/slides/:deckId/:slideIndex`, `/capabilities`, `/rerender`), deck folders | Filesystem (`assets/media/files/` & `.renders/`) + JSON (`data/pptx-decks.json`) |
| `hitems` | Legacy `.hly` / quick alert & notice items | Filesystem (`data/alerts.hly`) |
| `navigation` | Output controls (Blackout/Clear Text/Freeze), bottom `LiveSlideStrip`, themes, monitor config, diagnostics, top bar | JSON (`*-settings.json`) + FSM |
| `stage` | Stage display clock, timers, preacher alerts, stage theme | FSM + Daemon state |
| `broadcast` | Broadcast lower-third configuration and rendering contracts | FSM + JSON |
| `remote` | LAN QR pairing, role-scoped tokens (Operator / Preacher), remote views | JSON (`data/remote-config.json`) |
| `automation` | Visual DAG node editor (`@xyflow/react`) and OBS/HTTP webhook runner | JSON (`automation.json`) |
| `keymap` | Customizable global keyboard shortcuts and chord matcher | JSON (`keybindings.json`) |

---

## 4. Layer Dependency Rules

Enforced mechanically by `eslint-plugin-boundaries`:
- `packages/core` → zero dependencies on `slices/*` or `apps/*`.
- `slices/*/contracts` → pure Zod v4 / TypeScript contracts; may import `@lumen/core`, never `daemon` or `ui`.
- `slices/*/daemon` & `apps/daemon` → server-only; never import `ui` or `broadcast`.
- `slices/*/ui`, `apps/ui`, `apps/broadcast` → client-only; never import `daemon`.
- `apps/ui/src/components/ui` → design-system primitives; never import slice UI or operator views.
