# Proposal

## Why

The operator app has accumulated heavyweight configuration surfaces that add bundle weight, maintenance cost, and confusion for church operators: a lazy-loaded Monaco JSONC editor (`monaco-editor`, `json-editor.tsx`), raw JSON editing for `settings.json` and `keybindings.json`, custom shortcut editing, slide transition configuration (`ThemeTransitionsSection`, `SlideTransitionStage`), and a flat `Ferramentas` menu mixing day-to-day operational tools with system/app settings. Removing these layers and replacing raw JSON editing with a VS Code–style Settings modal and read-only Keybindings reference simplifies the product while keeping internal JSON/JSONC persistence intact for the daemon and CLI.

## What Changes

- **BREAKING** Remove `monaco-editor` from `apps/ui/package.json` and delete `apps/ui/src/components/ui/json-editor.tsx`, Monaco worker declarations (`apps/ui/src/vite-env.d.ts`), `.monaco-editor` CSS rules (`apps/ui/src/index.css`), and `.monaco-editor` guards in `reload-guard.ts` and `useKeybindings.ts`.
- **BREAKING** Remove user-facing raw JSON/JSONC editing tabs for `settings.json` and `keybindings.json` from `SettingsModal` and remove the `Editar atalhos (JSON)` button from `KeymapModal`.
- **BREAKING** Disable end-user shortcut customization for now: keep `KeymapModal` as a clean VS Code–style read-only modal listing all keybindings (search/filter, grouped categories, formatted combos). Remove UI-only raw/schema/reset editor hooks (`useKeymapRawQuery`, `useKeymapSchemaQuery`, `useSaveRawKeymapMutation`, `useResetKeymapMutation`).
- **BREAKING** Remove visual slide transitions as bloat: remove the `Transições` tab from `ProjectionThemeModal`, delete `ThemeTransitionsSection.tsx` and `slide-transition-stage.tsx`, remove `useSlideTransitionMeta.ts` and its test, remove `textTransition`/`textTransitionMs`/`mediaTransition`/`mediaTransitionMs` from `projector-contracts.ts` and `apps/daemon/settings.json`, and remove `data-disable-projector-transitions` plumbing from `main.tsx` and `ProjectorStageLayers.tsx`.
  - *Note on superseded note:* This intentionally supersedes the earlier post-`v0.5.0-beta.8` note in `docs/notes/notes.md` proposing a redesign of the `Transições` tab.
  - *Note on FSM:* `packages/core/src/fsm/fsm-reducer.ts`'s `applySlideTransition` is purely state-index clamping and stays untouched.
- Replace the Monaco-based `SettingsModal` with a VS Code–style structured **Settings** modal (left category sidebar + searchable right pane with native Cordis UI primitives) covering only genuine app/performance/bible/live-strip/topbar preferences — removing `EditorSettingsSchema` (`fontSize`, `tabSize`, `autoFormatOnPaste`, `errorLens`).
- Separate **app operations** from **settings/system** cleanly across `OperatorTopBar` (`TopBarToolsMenu`, `topbar-tools-entries.tsx`, `topbar-tool-catalog.ts`) and `SpotlightDialog` (`spotlight-tool-actions.ts`), keeping day-to-day worship tools distinct from the unified Settings modal and system utilities.
- Keep internal daemon JSON/JSONC persistence (`SettingsRepository`, `KeymapRepository`, `settings.json`, `keybindings.json`, `jsonc-parser`, core `GET/POST /api/settings`, `GET /api/keymap`, and CLI commands) unchanged so daemon runtime and automation remain functional.

## Capabilities

### New Capabilities
- `operator-settings`: Structured VS Code–style Settings modal and clean separation between operational tools and system/app settings, backed by internal daemon JSON persistence.
- `keybindings-reference`: Read-only VS Code–style keyboard shortcuts modal with search, category grouping, and no user-editable JSON or rebinding UI.
- `projector-output-no-transitions`: Direct projector slide output updates without configurable text/media slide transition presets or transition editor UI.

### Modified Capabilities
<!-- None — OpenSpec was just initialized with no existing specs under openspec/specs/. -->

## Impact

- **Dependencies**: Removes `monaco-editor` from `apps/ui/package.json` (keeps `jsonc-parser` in root `package.json` for daemon repositories and contracts).
- **UI**: `apps/ui/src/components/ui/json-editor.tsx`, `apps/ui/src/components/ui/motion/slide-transition-stage.tsx`, `apps/ui/src/index.css`, `apps/ui/src/main.tsx`, `apps/ui/src/vite-env.d.ts`, `apps/ui/src/core/platform/reload-guard.ts`, `apps/ui/src/operator/spotlight/*`, `slices/navigation/ui/**`, `slices/keymap/ui/**`.
- **Contracts & Daemon**: `slices/navigation/contracts/settings-contracts.ts`, `slices/navigation/contracts/projector-contracts.ts`, `slices/navigation/daemon/routes/settings-router.ts`, `slices/keymap/daemon/routes/keymap-router.ts`, `apps/daemon/settings.json`.
- **Docs & Tests**: `docs/ARCHITECTURE.md`, `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, `docs/DESIGN.md`, `scripts/capture-screenshots.ts`, `slices/navigation/ui/__tests__/use-slide-transition-meta.test.tsx`, `e2e/operator-console.e2e.ts`.
