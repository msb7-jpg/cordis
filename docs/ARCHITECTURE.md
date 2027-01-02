# System Architecture — Cordis (`.`)

High-level architecture, runtime topology, vertical slice map, and persistence boundaries for Cordis.

---

## 1. Runtime Topology

Cordis is a **local-first, single-machine live projection system** (with optional LAN remote control and OBS broadcast overlay):

```mermaid
flowchart LR
    OP["Operator UI (React 19 / Tauri :3000)"] -- "HTTP (Ky + Zod)" --> API["Bun Daemon HTTP API (:4040)"]
    OP <-- "WebSocket (/ws screen-state)" --> WS["Daemon WS Pub/Sub"]
    PRJ["Projector Window (/projector)"] <-- "WebSocket" --> WS
    STG["Stage Display (/stage)"] <-- "WebSocket" --> WS
    REM["LAN Remotes (/remote, /preacher)"] <-- "HTTP + WS" --> API
    OBS["Broadcast Overlay (:5174)"] <-- "WebSocket" --> WS
    API --> FSM["FsmEngine (@cordis/core)"]
    FSM --> WS
    API --> DB["SQLite WAL + FTS5 (cordis.db)"]
    API --> JSON["Atomic JSON Stores (data/*.json)"]
    API --> DAG["Automation DAG Runner (OBS/HTTP)"]
```

---

## 2. Monorepo Workspace Map (``)

| Workspace / Directory | Role | Runtime |
| --- | --- | --- |
| `packages/core` | Pure FSM reducer/engine, EventBus, Pino logger (`createLogger`), shared types | Isomorphic (Bun + Browser) |
| `packages/eslint-plugin-component-exports` | Local ESLint plugin enforcing component-only exports in `.tsx` files | Dev / Lint |
| `packages/eslint-plugin-no-untyped-string-comparison` | Local ESLint plugin banning untyped string comparisons via `ts.TypeChecker` | Dev / Lint |
| `apps/daemon` | Bun HTTP server (`:4040`), WebSocket hub, SQLite client, CLI (`cordis`) | Bun |
| `apps/ui` | Operator Console, Projector, Stage, Remotes (Vite + React 19 + Tauri v2) | Browser / Tauri |
| `apps/broadcast` | Standalone transparent lower-third / OBS Browser Source overlay (`:5174`) | Browser / OBS |
| `tools/webgl-backgrounds` | Developer-only WebGL shader library (`chromatic-flame`, `volumetric`, `organic-gradient`), per-family Storybook stories with native uniform Controls, and `bun run backgrounds:render` Playwright `.webm` + `.jpg` exporter (excluded from shipped app builds) | Dev / Storybook / Bun |

---

## 3. Vertical Slices (`slices/`)

Each slice encapsulates `contracts/` (Zod v4 schemas), `daemon/` (persistence & routes), and `ui/` (components, hooks, queries, services):

| Slice | Domain Responsibility | Persistence |
| --- | --- | --- |
| `songs` | Song library, FTS5 search, Vagalume import, song history | SQLite (`songs`, `songs_fts`, `song_history`) |
| `bible` | Bible `.bib` ingestion, version management, Unicode catalog/parser with `Jó`/`João` disambiguation, `/api/bible/books`, `/chapter`, `/lookup?book=`, `/suggest?book=`, `BibleStudioModal` (`Ctrl+B`) + verse-by-verse arrow nav + `X–Y` range selection, FTS5 search | SQLite (`bibles`, `bible_books`, `bible_verses`, `bible_verses_fts`) |
| `liturgy` | Service schedule (`Roteiro Litúrgico`), item ordering, quick presentation | JSON (`culto.json`) |
| `media` | Service media (`images/`, `videos/`, `audios/`), isolated theme backgrounds (`backgrounds/worship/`, `backgrounds/bible/`), playlists, playback store, EQ | Filesystem (`assets/media/`) + JSON (`media-playlists.json`) |
| `pptx` | Native OpenXML metadata extraction, serialized convert-once coordinator (`pptx-render-coordinator.ts`, `PowerPoint COM` / `LibreOffice + PDF rasterizer`), live `PPTX_RENDER_PROGRESS` WS telemetry, HTTP slide serving (`/api/pptx/slides/:deckId/:slideIndex`, `/capabilities`, `/rerender`, `/rerender-batch`), deterministic `pt-BR` sorting, deck folders | Filesystem (`assets/media/files/` & `.renders/`) + JSON (`data/pptx-decks.json`) |
| `hitems` | Legacy `.hly` / quick alert & notice items | Filesystem (`data/alerts.hly`) |
| `holyrics-import` | Guided Holyrics migration scanner & selective importer (`.hbac`, `.zip`, `database.db`, `*.hly`, `history.json`, `.bib`, media) showing `importable` / `partial` / `unsupported` items | In-memory scan staging + target slice repositories |
| `navigation` | Output controls (Blackout/Clear Text/Freeze), bottom `LiveSlideStrip`, themes, monitor config, diagnostics, opt-in CLI control (`CliAccessModal`, `/api/cli/config`), editable top bar slots (`TopBarToolSlots`), and internal JSONC `settings.json` (`/api/settings`, `/raw`, `/template`, `/schema`) | JSONC (`settings.json`) + FSM |
| `stage` | Stage display clock, timers, preacher alerts, stage theme | FSM + Daemon state |
| `broadcast` | Broadcast lower-third configuration and rendering contracts | FSM + JSON |
| `remote` | LAN QR pairing, role-scoped tokens (Operator / Preacher), remote views | JSON (`data/remote-config.json`) |
| `automation` | Visual DAG node editor (`@xyflow/react`) and OBS/Lumikit SHOW (`ACTION_LUMIKIT`: scenes, RLE icons, blackout)/HTTP/toast (`NOTIFY_OPERATOR` → `OPERATOR_TOAST` WS) runner | JSON (`automation.json`) |
| `keymap` | Global keyboard shortcuts reference (`KeymapModal`, read-only) and chord matcher (daemon routes `/api/keymap`, `/raw`, `/schema`, `/reset` kept for CLI/internal persistence) | JSONC (`keybindings.json`) |
| `trash` | Recoverable soft-delete backups (`MEDIA`, `DECK`, `FLOW`) injected into `ApiContext.trashRepo` | Filesystem (`.trash/`) + JSON (`data/trash.json`) |

---

## 4. Layer Dependency Rules

Enforced mechanically by `eslint-plugin-boundaries`:
- `packages/core` → zero dependencies on `slices/*` or `apps/*`.
- `slices/*/contracts` → pure Zod v4 / TypeScript contracts; may import `@cordis/core`, never `daemon` or `ui`.
- `slices/*/daemon` & `apps/daemon` → server-only; never import `ui` or `broadcast`.
- `slices/*/ui`, `apps/ui`, `apps/broadcast` → client-only; never import `daemon`.
- `apps/ui/src/components/ui` → design-system primitives; never import slice UI or operator views.

---

## 5. Desktop Packaging & Distribution (Windows NSIS)

Packaged Windows builds combine Tauri v2 with a Bun-compiled daemon sidecar (see [`docs/plans/windows-distribution.md`](plans/windows-distribution.md)):

- **Sidecar (`cordis-daemon-x86_64-pc-windows-msvc.exe`):** Compiled via `bun build --compile --target=bun-windows-x64` with `NODE_ENV=production` so Pino skips `pino-pretty` worker transports. Managed by `apps/ui/src-tauri/src/daemon.rs` (`tauri-plugin-shell` + `tauri-plugin-single-instance`), which terminates the Windows process tree (`taskkill /F /T /PID`) and waits for port `4040` release on shutdown/update. `apps/ui/src-tauri/nsis/installer-hooks.nsh` also terminates any running `cordis-daemon.exe` in `NSIS_HOOK_PREINSTALL` and `NSIS_HOOK_PREUNINSTALL` before extracting or removing files.
- **Same-Origin Static Serving (`apps/daemon/src/api/static-server.ts`):** When `CORDIS_RESOURCES_DIR` is set, the daemon serves `resources/ui/` (SPA fallback for `/`, `/projector`, `/stage`, `/remote/*`) and `resources/broadcast/` (under `/broadcast/`) on port `4040`. Tauri boots on an embedded splash page (`src-tauri/splash/index.html`), polls `GET /api/status`, and navigates all desktop windows to `http://127.0.0.1:4040/*` with `capabilities/default.json` `remote.urls` enabled.
- **Runtime Paths (`apps/daemon/src/runtime-paths.ts`):** Centralizes `CORDIS_DATA_DIR` (`%APPDATA%\com.cordis.desktop` or `<exe_dir>/data` when `portable.txt` sits beside `Cordis.exe`), `CORDIS_RESOURCES_DIR` (including `seeds/pt_acrf.bib`), and optional `<CORDIS_DATA_DIR>/bin/ffmpeg.exe`.
- **Build & Release Pipeline:** `scripts/prepare-windows-bundle.ts` (`make prepare-win-bundle`) stages resources and compiles the sidecar; `make win-exe` builds the NSIS installer locally (`cargo-xwin` on Linux or native MSVC on Windows); `.github/workflows/build-windows.yml` builds, signs (`TAURI_SIGNING_PRIVATE_KEY`), generates `latest.json` (`scripts/generate-latest-json.ts`), and publishes `Cordis-Windows-x64-Installer` (plus `.exe.sig` and `latest.json` for `tauri-plugin-updater` on `v*` tags).
