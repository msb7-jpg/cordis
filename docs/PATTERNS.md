# Architecture & Engineering Patterns — Cordis (`.`)

> Canonical engineering patterns, zero-overlap mechanical gates, and documentation standard for ``.
> For hard bans and `make check`, see [`GEMINI.md`](../GEMINI.md) and [`AGENTS.md`](../AGENTS.md). For domain invariants, see [`docs/BUSINESS_RULES.md`](BUSINESS_RULES.md).

---

## 1. Monorepo & Vertical Slice Architecture

Cordis uses a **Vertical Slice (Full-Stack Slice)** monorepo layout:

```text

├── packages/
│   ├── core/               # Pure, side-effect-free FSM, EventBus, Pino logger
│   ├── eslint-plugin-component-exports/
│   └── eslint-plugin-no-untyped-string-comparison/
├── apps/
│   ├── daemon/             # Thin Bun HTTP/WS server, SQLite WAL client, router composition
│   ├── ui/                 # React 19 SPA (OperatorView, ProjectorView, StageView, Remotes)
│   └── broadcast/          # Standalone transparent lower-third / OBS overlay app
└── slices/<domain>/        # Self-contained vertical slices (12 domains)
    ├── contracts/          # Zod v4 schemas, domain types, pure helpers
    ├── daemon/             # Repositories (SQLite/JSON), engines, HTTP route handlers
    ├── ui/                 # Components, headless controllers, TanStack queries, HTTP services
    └── index.ts            # Public slice boundary with TSDoc header
```

### Boundary Rules (Enforced by `eslint-plugin-boundaries` & `component-exports`)
- **Thin Orchestrators (`<= 120` lines):** Entrypoints (`apps/daemon/src/index.ts`, `apps/daemon/src/api/router.ts`, `apps/ui/src/App.tsx`, `OperatorView.tsx`, `apps/broadcast/src/App.tsx`) compose dependencies and delegate routing/logic.
- **Strict Layer Isolation:** `core` ↛ `slices`/`apps`; `contracts` ↛ `daemon`/`ui`/`apps`; `daemon` ↛ `ui`/`broadcast`; `ui`/`broadcast` ↛ `daemon`; `apps/ui/src/components/ui` ↛ `slices/*/ui`/`operator`.
- **Cross-Slice UI Guard:** New cross-slice imports into `slices/<other>/ui/(components|hooks|store)/**` are blocked by `eslint-plugin-boundaries` (only existing Phase-B allowlisted couplings remain while `navigation` is split). Promote shared UI primitives to `@ui/components/ui/` and shared hooks/utils to `@ui/core/`.
- **Cohesive Feature Subfolders:** Slices with `> 8` components group `ui/components/` into semantic feature subfolders (e.g., `canvas/`, `nodes/`, `grid/`, `projector/`). Loose `.ts` files are forbidden at the root of `slices/*/ui/components/` (`component-exports/components-file-structure`).
- **Naming & Directories:** Slice `.tsx` components must use `PascalCase.tsx`. Every file inside `hooks/` must start with `use[A-Z]` or `use-` (`component-exports/hooks-file-naming`); pure helpers, renderers, and actions live in `utils/`. Storybook stories live in `__stories__/` (mirroring `__tests__/`).
- **No Barrel Re-Exports (`export * from`):** Named exports only. Import React components directly from their concrete `.tsx` file.
- **Read-Only Legacy Reference:** Any legacy Holyrics extraction folders (`holyrics-source`) are strictly read-only.

---

## 2. Core State Management & Sync Patterns

### 2.1 Pure Immutable FSM (`packages/core/src/fsm/`)
- Projection state is governed by a pure reducer `(ScreenState, ActionCommand) => ScreenState` (`fsm-reducer.ts`) with zero I/O or timers.
- Every state change increments `ScreenState.version` and updates `timestamp = Date.now()`.
- `FsmEngine.dispatch()` notifies subscribers strictly on referential inequality (`nextState !== prevState`).

### 2.2 Daemon WebSocket Pub/Sub (`apps/daemon/src/ws/ws-handler.ts`)
- Single Bun WebSocket topic: `'screen-state'`.
- On connect: daemon emits `SYNC_STATE` (`state`, `stageState`, `projectorConfig`, `globalTheme`).
- On mutations: daemon publishes incremental events (`STATE_CHANGED`, `STAGE_STATE_CHANGED`, `DISPLAY_CONFIG_CHANGED`).
- Media telemetry (`MEDIA_PLAYBACK_COMMAND`, `MEDIA_PLAYBACK_STATUS`) relays directly across `'screen-state'` without persisting.

### 2.3 Frontend External Store + Preact Signals
- **External Stores (`useSyncExternalStore`):** WebSocket transport (`CordisWebSocketStore`) and cross-component A/V playback (`mediaPlaybackStore`) use external stores—never `new WebSocket()` in `useEffect`.
- **Local & Derived UI State (`@preact/signals-react`):** Use `useSignal` and `useComputed` with `@preact/signals-react-transform` enabled in Vite. Classic `useState`/`useMemo`/`useEffect`/`useRef`/`useCallback` are banned in UI components; `useEffect`/`useRef` are restricted to `**/hooks/*.ts` and `**/store/*.ts`.
- **Anti-Prop-Drilling & Scoped Contexts:** Never drill props $> 2$ levels deep. Wrap cohesive subtrees in a domain-scoped Context with a **narrow explicit interface** (`BibleStudioContext`, `LiturgyTabContext`, `MediaGridContext`)—never dump raw `ReturnType<typeof use*Controller>` into Context. Zero re-render cost applies only when passing **stable `Signal` references** (avoid unwrapping `.value` before the leaf consumer).
- **Max Props & Command Objects (`component-exports/max-component-props`):** Interfaces or type literals ending in `*Props` are capped at **12 properties** (strictly enforced by ESLint). Group multiple flat callbacks and fields into cohesive domain command/state objects (`target`/`state` + `actions`).
- **Utility Hooks (`@reactuses/core`):** Prefer `@reactuses/core` (`useDebounce`, `useEventListener`, `useToggle`) over custom effects.

---

## 3. Network, Validation & Persistence Patterns

- **Strict JSON / JSONC + Zod v4 (Zero YAML):** Operational persisted documents (`culto.json`, `automation.json`, `media-playlists.json`, `data/pptx-decks.json`, `data/remote-config.json`, `*-settings.json`) are strict JSON validated with Zod v4 schemas in `slices/<domain>/contracts/`. User-editable `settings.json` and `keybindings.json` support JSONC (`//` comments and trailing commas via `jsonc-parser`), still validated strictly with Zod v4.
- **Typed HTTP Client & TanStack Query v5:** All HTTP requests go through `slices/<domain>/ui/services/*-service.ts` wrapping `httpClient` (Ky + Zod `unwrapAndParse`). Read endpoints use `queryOptions` + hierarchical query keys; mutations invalidate affected keys in `onSuccess`.
- **SQLite WAL + FTS5 (`apps/daemon/src/db/db-client.ts`):** Indexed searchable collections (`songs`, `songs_fts`, `bibles`, `bible_verses_fts`) run with `PRAGMA journal_mode = WAL` and transactional multi-table writes.
- **Atomic JSON Writes & Path Safety:** Write to `.tmp` then `renameSync` (unlinking `.tmp` on failure). Sanitize user-supplied paths with root-prefix containment guards and `decodeURIComponent` on URL params.

---

## 4. Zero-Overlap Mechanical Gates & Testing Pyramid

Every rule is enforced mechanically by `make check` with zero overlap:

| Gate | Tool | Responsibility |
| --- | --- | --- |
| Types & Unused | `tsc --noEmit` | `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters` |
| Formatting | `biome format` | 2-space indent, `lineWidth: 120`, single quotes, `asNeeded` arrow parens |
| Static Rules | `eslint` | `id-length >= 3`, `max-lines` (`120`/`200`/`300`), `boundaries`, `component-exports`, `no-untyped-string-comparison`, `react-hooks`, Signals import restrictions, `jsdoc`/`tsdoc`, `no-explicit-any`, **`@shadcn/lint`** (`no-restyle`, `no-raw-colors`, `no-arbitrary-values`, `no-inline-styles`, `no-unknown-classes`, `require-static-classes`), and **`eslint-plugin-ui-primitives`** (`no-native-controls`, `no-interactive-non-semantic`, `no-styled-surface-div`) |
| Dead Code & Health | `fallow` | `dead-code`, `dupes`, cyclomatic (`<= 15`), cognitive (`<= 20`), CRAP (`<= 100`) |
| Unit & Integration | `bun test` | Pure FSM, contracts, SQLite/JSON repositories, API router, CLI, external stores |
| E2E & Accessibility | `make test-e2e` | Playwright full-stack flows + WCAG 2.1 A/AA `@axe-core/playwright` (`e2e/a11y.e2e.ts`) |

---

## 5. Documentation Standard

All repository documentation follows this canonical layout (single source of truth per concern):

| Location | Naming Pattern | Purpose |
| --- | --- | --- |
| `docs/<UPPER_SNAKE_CASE>.md` | `ARCHITECTURE.md`, `BUSINESS_RULES.md`, `FLOWS.md`, `PATTERNS.md`, `DESIGN.md`, `DECISIONS.md`, `RECURRING_ISSUES.md` | Living canonical system docs |
| `docs/adr/<NNNN>-<kebab-case>.md` | `0001-vertical-slice-bun-monorepo.md` | Milestone Architecture Decision Records |
| `docs/plans/<kebab-case>.md` | `engineering-gates-transfer.md` | Pre-code feature specs |
| `docs/audits/<kebab-case>.md` | `rules-reality-map.md` | System & rule audits |
| `AGENTS.md` / `GEMINI.md` | `GEMINI.md` (root), `AGENTS.md` (root pointer & `AGENTS.md`) | Agent contracts & mechanical gates |
