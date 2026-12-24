# Monorepo Rules

Scoped engineering rules for the Cordis TypeScript/Bun monorepo. See [`GEMINI.md`](GEMINI.md) for hard bans and `make check`, [`docs/PATTERNS.md`](docs/PATTERNS.md) for architecture patterns, and [`docs/DESIGN.md`](docs/DESIGN.md) for the Slate Pro Studio UI contract.

## 1. Toolchain & Zero-Overlap Gates
- **Package Manager & Runner:** Always use **`bun`** (`bun install`, `bun run ...`, `bun x ...`). Never use `npm` or `npx`.
- **Zero-Overlap Gates (`make check`):**
  - `tsc --noEmit` (`tsconfig.base.json`, `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`) owns types and unused locals.
  - `biome` (`biome.json`, `lineWidth: 120`, single quotes, `asNeeded` arrow parens, `linter.enabled: false`) owns formatting.
  - `eslint` (`eslint.config.js`) owns `id-length >= 3`, `max-lines`, `react-hooks`, `no-explicit-any`, `boundaries`, `component-exports`, `jsdoc`/`tsdoc`, `no-restricted-imports` (Preact Signals), `no-untyped-string-comparison`, `@shadcn/lint` (design-system token/restyle/arbitrary/inline/unknown/static checks), and `ui-primitives/*` (bans native HTML controls, clickable `div`/`span`, and styled surface `div`s).
  - `fallow` (`.fallowrc.json`, `bun run analyze`) owns `dead-code`, `dupes`, and cyclomatic/cognitive `health`.
  - `bun test` owns unit and integration tests; `bun run test:e2e` owns Playwright E2E + WCAG 2.1 A/AA (`@axe-core/playwright`).

## 2. Vertical Slice & Boundary Discipline
- **Vertical Slices (`slices/<domain>/`):** Each slice owns `contracts/` (pure Zod v4 schemas/types), `daemon/` (SQLite/JSON repositories, HTTP route handlers, engines), `ui/` (components, headless controllers, TanStack Query factories, Ky services), and an `index.ts` entrypoint with TSDoc header (`@module`, `@description`, `## Responsabilidades:`, `## Comunicação e Fronteiras:`).
- **Enforced Layer Boundaries (`eslint-plugin-boundaries`):**
  - `packages/core` must never import `slices/*` or `apps/*`.
  - `slices/*/contracts` must never import `daemon`, `ui`, or `apps/*`.
  - `daemon` modules must never import `ui` or `broadcast`; `ui`/`broadcast` must never import `daemon`.
  - Shared UI primitives (`apps/ui/src/components/ui/**`) must never import slice UI or operator views.
- **Thin Orchestrators (`<= 120` lines):** `apps/ui/src/App.tsx`, `OperatorView.tsx`, `apps/daemon/src/index.ts`, `apps/daemon/src/api/router.ts`, and `apps/broadcast/src/App.tsx` compose dependencies and delegate logic.
- **File Size Caps:** `<= 120` lines for orchestrators, `<= 200` lines for UI modules, `<= 300` lines for daemon/core/contract modules.

## 3. Frontend Rules (`apps/ui`, `apps/broadcast`, `slices/*/ui`)
- **Component Export Boundary (`component-exports/only-component-and-props`):** React component `.tsx` files (excluding `apps/ui/src/components/ui/**`) may only export React component(s) and their matching `<ComponentName>Props` interface. Move shared types, constants, and helpers to `.ts` modules or hooks.
- **Idiomatic Preact Signals:** Always use `useSignal` and `useComputed` from `@preact/signals-react`. `@preact/signals-react-transform` (configured in `vite.config.ts`) tracks `.value` reads automatically, so `@preact/signals-react/runtime` (`useSignals()`) is banned. Classic React hooks (`useState`, `useMemo`, `useEffect`, `useRef`, `useCallback`) are banned in components; `useEffect`/`useRef` are only permitted inside `**/hooks/*.ts` and `**/store/*.ts` for genuine DOM/external subscriptions.
- **Utility Hooks:** Prefer `@reactuses/core` (e.g. `useDebounce`, `useEventListener`, `useToggle`) over ad-hoc effects.
- **External Store for WebSocket & Playback:** Consume live daemon state via `useSyncExternalStore` (`CordisWebSocketStore`, `mediaPlaybackStore`), never `new WebSocket()` in `useEffect`.
- **TanStack Query v5 + Ky + Zod v4:** All HTTP calls go through `slices/<domain>/ui/services/*-service.ts` using `httpClient`; read queries use `queryOptions` + hierarchical query keys; mutations invalidate affected keys in `onSuccess`.
- **Anti-Prop-Drilling & Max Props Contract (`component-exports/max-component-props`):** Never exceed **12 props** on any component or `*Props` interface/type literal (enforced by ESLint with zero allowlists). Never drill props $> 2$ levels deep; use **Scoped Contexts** with narrow explicit interfaces (e.g. `BibleStudioContext`, `LiturgyTabContext`, `MediaGridContext`) rather than dumping `ReturnType<typeof use*Controller>`. Zero re-render overhead requires passing stable `Signal` instances rather than unwrapped `.value` snapshots. Group related callbacks and fields into cohesive command objects (`target`/`state` + `actions`) without turning them into oversized bags (`MediaContextMenuActions` / `OperatorTopBarToolActions`). Prefer compound components and slot composition (`children`, `data-slot`) over intermediate courier components.
- **shadcn-First, Anti-Shortcut & Flex/Grid Overflow Prevention:** Outside `apps/ui/src/components/ui/`, never write raw `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>`, `<kbd>`, `<table>`, clickable `<div>`/`<span>`, or surface-chrome classes (`bg-*`, `border*`, `rounded-*`, `shadow-*`, `ring-*`) on container divs. Always use semantic `@theme` tokens (`apps/ui/src/index.css`) and domain-agnostic variants from `apps/ui/src/components/ui/` (never domain-named variants like `operator-btn`). Register every custom `--text-*` `@theme` token in `extendTailwindMerge` (`apps/ui/src/lib/utils.ts`) with a unit test in `utils.test.ts` so `cn()` never strips font sizes alongside `text-*` color tokens. Use horizontal-only padding (`px-xs`/`px-sm`/`px-md`) on fixed-height bars, `AspectFitFrame` for ratio-locked adaptive preview frames (`16/9`, `4/3`, `1/1`), and `data-slot` attributes on compound primitives. Add `min-w-0` to `flex-1` and CSS Grid children whenever descendants truncate or contain tables/inputs. `apps/broadcast` (Tailwind v3.4) is excluded from `@shadcn/lint`.

## 4. Backend & Code Hygiene (`packages/core`, `apps/daemon`, `slices/*/daemon`)
- **Pure FSM Core:** `packages/core/src/fsm/` is a pure reducer `(ScreenState, ActionCommand) => ScreenState` with zero side effects.
- **Structured Logging:** Never use `console.log` in daemon/core; always use `createLogger(moduleName)` from `@cordis/core` (Pino).
- **Clean Code & TSDoc:** `id-length >= 3` (exceptions: `_`, `id`, `on`, `cn`, `ky`), zero `export * from`, zero untyped string comparisons, and valid TSDoc (`tsdoc/syntax`, `jsdoc/require-jsdoc`) on public symbols.
- **Read-Only Legacy Reference:** Never edit `src/com/` or `extracted_*`.
