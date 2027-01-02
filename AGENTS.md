# Monorepo Rules

Scoped engineering rules for the Cordis TypeScript/Bun monorepo. See [`GEMINI.md`](GEMINI.md) for hard bans, commands, and Definition of Done; [`docs/PATTERNS.md`](docs/PATTERNS.md) for architecture patterns; [`docs/DESIGN.md`](docs/DESIGN.md) for the Slate Pro Studio UI contract; and [`docs/RECURRING_ISSUES.md`](docs/RECURRING_ISSUES.md) for historical root-cause prevention.

## 1. Pre-Change Reuse & Discovery Gate (Mandatory)
Before creating any UI component, hook, helper, or formatter:
1. **Check the Reuse Index** below first.
2. **Query Storybook via CLI only (never MCP):** run `bunx storybook tools docs list`, then `bunx storybook tools docs show --id <id>` (indexes the 58 co-located `*.stories.tsx` files, not un-storied/coupled components).
3. **Search semantically with `rg`** across `apps/ui/src/components/ui/`, the target slice's `ui/`, and sibling slices for reusable pieces without stories (see [`docs/audits/component-reusability-report.md`](docs/audits/component-reusability-report.md)).
4. **Check `@reactuses/core`** (`useDebounce`, `useEventListener`, `useToggle`) before writing manual `addEventListener`, debounce, or toggle effects.
5. **Check [`docs/RECURRING_ISSUES.md`](docs/RECURRING_ISSUES.md)** when touching DnD, Tauri release builds, thumbnails/trash, TopBar layout, or desktop↔mobile parity.

### Compact Reuse Index
- **UI Primitives (`apps/ui/src/components/ui/`):** `CopyButton` (`copy-button.tsx`), `StatefulButton` (`stateful-button.tsx`), `MediaThumbCard` (`media-thumb-card.tsx`), `AspectFitFrame` (`aspect-fit-frame.tsx`), `FrozenIndicatorIcon` (`frozen-indicator-icon.tsx`), `RefreshButton`, `Modal`, `SegmentedControl`, `Switch`, `ScrollArea`, `EmptyState`, `Skeleton`, `Tooltip`, `ContextMenu`, `PopoverMenuPresence`.
- **Icons:** `@ui/components/ui/icons` only (`AdaptedIcon` locks `strokeWidth={1.5}` — never pass `strokeWidth` overrides; `Sparkles` is banned).
- **Motion Primitives (`apps/ui/src/components/ui/motion/`):** `MotionProvider`, `PresencePanel`, `BlurReveal`, `CollapsibleRegion`, `OverlayPresence`, `RetainedOverlay`, `AnimatedHeight`.
- **Canonical Domain Components & Helpers:** `ProjectorScreen` (`slices/navigation/ui/components/projector/ProjectorScreen.tsx` — always use `<ProjectorScreen isPreview />` for slide previews), `formatSingleVerseReference` / `buildBiblePresentationSlides` (`slices/bible/contracts/bible-slide-helpers.ts`), `isInternalCordisDrag` / `splitDisplayFileName` (`apps/ui/src/core/utils/drag-and-file-helpers.ts`), `useMarqueeSelection` (`apps/ui/src/core/hooks/useMarqueeSelection.ts`).
- **Hooks:** `@reactuses/core` (`useDebounce`, `useEventListener`, `useToggle`), `CordisWebSocketStore` / `mediaPlaybackStore` via `useSyncExternalStore`.

## 2. Vertical Slice & Boundary Discipline
- **Vertical Slices (`slices/<domain>/`):** `contracts/` (pure Zod v4 schemas/helpers), `daemon/` (SQLite/JSON repos, HTTP routes, engines), `ui/` (components, headless controllers, TanStack Query factories, Ky services), and `index.ts` entrypoint with TSDoc header.
- **Layer Boundaries (`eslint-plugin-boundaries`):** `packages/core` ↛ `slices/*`/`apps/*`; `contracts` ↛ `daemon`/`ui`/`apps/*`; `daemon` ↛ `ui`/`broadcast`; `ui`/`broadcast` ↛ `daemon`; `apps/ui/src/components/ui/**` ↛ slice UI/operator views.
- **File Size Caps:** `<= 120` lines for thin orchestrators (`App.tsx`, `OperatorView.tsx`, `daemon/src/index.ts`, `router.ts`, `broadcast/src/App.tsx`), `<= 200` lines for UI modules, `<= 300` lines for daemon/core/contract modules.

## 3. Frontend Rules (`apps/ui`, `apps/broadcast`, `slices/*/ui`)
Scoped checklists live in [`.agents/rules/frontend.md`](.agents/rules/frontend.md) (plus [`.agents/rules/testing.md`](.agents/rules/testing.md) and [`.agents/rules/daemon.md`](.agents/rules/daemon.md)). Key invariants:
- **Exports & Props (`component-exports/*`):** `.tsx` component files (outside `components/ui/`) export only component(s) and `<Name>Props`, and use `PascalCase.tsx` in slices. `hooks/` accepts only `use*.ts` (non-hook helpers go to `utils/`), no loose `.ts` files at the root of `ui/components/`, slices with `> 8` components group into feature subfolders, and stories live in `__stories__/` (mirroring `__tests__/`). Max **12 props** per component; never drill $> 2$ levels — use narrow **Scoped Contexts** passing stable `Signal` instances.
- **Signals & Stores:** `useSignal` / `useComputed` from `@preact/signals-react` (`useSignals()` banned). Classic `useState`/`useMemo`/`useEffect`/`useRef`/`useCallback` banned in components (`useEffect`/`useRef` only in `**/hooks/*.ts` and `**/store/*.ts`).
- **Design System (`@shadcn/lint`, `ui-primitives/*`):** No raw HTML controls, clickable `div`/`span`, or surface-chrome `div`s outside `components/ui/`. Use `@theme` tokens (`apps/ui/src/index.css`) and register every custom `--text-*` token in `extendTailwindMerge` (`apps/ui/src/lib/utils.ts` + `utils.test.ts`). Add `min-w-0` on `flex-1`/Grid children with truncating text or tables. `apps/broadcast` (Tailwind v3.4) is excluded from `@shadcn/lint`.
- **Encapsulated Motion (`motion/react`):** Never import `motion`/`motion/react`/`framer-motion` outside `apps/ui/src/components/ui/**`. Use `PresencePanel mode="enter-only"` for tabs (key by layout mode when positions match; spacing classes on inner wrappers). List `translate,scale` with `transform` in Tailwind v4. Stabilize `Modal` heights (`fixed-md`/`fixed-lg`/`fixed-xl`) and reserve optional `Field` hints (`\u00A0`). Never use `transition-all` on `ForegroundTextDisplay`.

## 4. Backend & Hygiene (`packages/core`, `apps/daemon`, `slices/*/daemon`)
- **Pure FSM Core:** `packages/core/src/fsm/` is a pure reducer `(ScreenState, ActionCommand) => ScreenState` with zero side effects.
- **Structured Logging:** Use `createLogger(moduleName)` from `@cordis/core` (Pino) — never `console.log` in daemon/core.
- **Clean Code & TSDoc:** `id-length >= 3` (exceptions: `_`, `id`, `on`, `cn`, `ky`), valid TSDoc on public symbols, zero `export * from` or untyped string comparisons.
- **Notes Maintenance:** When completing a fix or feature tracked in `docs/notes/notes.md`, update `docs/notes/notes.md` in the same diff (remove resolved items and orphaned screenshots in `docs/notes/`).
