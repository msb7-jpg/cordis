# Proposal

## Why

The operator app has accumulated heavyweight configuration surfaces that add bundle weight, maintenance cost, and confusion for church operators: a lazy-loaded Monaco JSONC editor (`monaco-editor`, `json-editor.tsx`), raw JSON editing for `settings.json` and `keybindings.json`, custom shortcut editing, and visual slide transition code (`ThemeTransitionsSection`, `ThemeTransitionPreviewStage`, `SlideTransitionStage`).

After removing editor and transition settings, only ~6 small headless preferences remain without dedicated UI (`performance.reduceMotionUi`, `bible.defaultVersion`, `bible.defaultDualVersion`, `liveStrip.defaultMinimized`/`defaultZoomIndex` — already persisted in `localStorage`, and `media.previewStartMuted`, plus daemon startup `stage` defaults). Building a full VS Code–style `SettingsModal` for that small surface would add chrome without shrinking `Ferramentas`. Keeping everything in `Ferramentas` for now keeps the operator experience simple, removes `monaco-editor` and `SettingsModal` completely, and leaves internal JSON/JSONC persistence intact for the daemon and CLI. A unified Settings modal can be introduced later once Cordis accumulates enough user-facing preferences to justify one.

## What Changes

- **BREAKING** Remove `monaco-editor` from `apps/ui/package.json` and delete `apps/ui/src/components/ui/json-editor.tsx`, Monaco worker declarations (`apps/ui/src/vite-env.d.ts`), `.monaco-editor` CSS rules (`apps/ui/src/index.css`), and `.monaco-editor` guards in `reload-guard.ts` and `useKeybindings.ts`.
- **BREAKING** Delete `SettingsModal.tsx` and `useSettingsModalController.ts` instead of replacing them with a VS Code–style modal. Remove `Configurações (JSON)` from `Ferramentas` (`topbar-tools-entries.tsx`), `TOPBAR_TOOL_CATALOG`, `TopBarToolIdSchema` (filtering legacy `"settings"` out of `topbar.slots` on read so existing user files stay valid), `SpotlightDialog` (`spotlight-tool-actions.ts`), and operator modal wiring (`OperatorView.tsx`, `OperatorUtilityModals.tsx`, `OperatorModalsStack.tsx`, `useOperatorModalsAndLiturgy.ts`, `operator-tool-actions.ts`, `topbar-types.ts`).
- **BREAKING** Remove UI-only raw/schema/reset hooks (`useSettingsRawQuery`, `useSettingsSchemaQuery`, `useSaveRawSettingsMutation`, `useKeymapRawQuery`, `useKeymapSchemaQuery`, `useSaveRawKeymapMutation`, `useResetKeymapMutation`) and remove the `Editar atalhos (JSON)` button from `KeymapModal`.
- **BREAKING** Disable end-user shortcut customization for now: keep `KeymapModal` as a clean VS Code–style read-only modal listing all keybindings (search/filter, grouped categories, formatted combos).
- **BREAKING** Remove remaining visual slide transitions as bloat: verify `ProjectionThemeModal` has no `Transições` tab (already removed under `standardize-projection-themes` 1.2), delete `ThemeTransitionsSection.tsx`, `ThemeTransitionPreviewStage.tsx`, `slide-transition-stage.tsx`, `slide-transition-stage.stories.tsx`, `useSlideTransitionMeta.ts` and its test, remove `textTransition`/`textTransitionMs`/`mediaTransition`/`mediaTransitionMs` from `projector-contracts.ts` and `apps/daemon/settings.json`, and remove `data-disable-projector-transitions` plumbing from `main.tsx` and `ProjectorStageLayers.tsx`.
  - *Note on FSM:* `packages/core/src/fsm/fsm-reducer.ts`'s `applySlideTransition` is purely state-index clamping and stays untouched.
- Keep `Ferramentas` cleanly separated between `Operação & Apoio` (8 items) and `Configurações & Sistema` (7 items, after removing `Configurações (JSON)`), aligned with `SpotlightDialog` and the interface tour (`tour-steps.ts`).
- Keep internal daemon JSON/JSONC persistence (`SettingsRepository`, `KeymapRepository`, `settings.json`, `keybindings.json`, `jsonc-parser`, core `GET/POST /api/settings`, `GET /api/keymap`, and CLI commands) unchanged so daemon runtime and automation remain functional.

## Capabilities

### New Capabilities
- `operator-settings`: Keeps operator configuration simple inside `Ferramentas` with no Monaco editor, raw JSON editing, or dedicated `SettingsModal` for now, while keeping internal daemon JSON/JSONC persistence intact.
- `keybindings-reference`: Read-only VS Code–style keyboard shortcuts modal with search, category grouping, and no user-editable JSON or rebinding UI.
- `projector-output-no-transitions`: Direct projector slide output updates without configurable text/media slide transition presets or transition editor UI.

### Modified Capabilities
<!-- None — OpenSpec was just initialized with no existing specs under openspec/specs/. -->

## Impact

- **Dependencies**: Removes `monaco-editor` from `apps/ui/package.json` (keeps `jsonc-parser` in root `package.json` for daemon repositories and contracts).
- **UI**: `apps/ui/src/components/ui/json-editor.tsx`, `apps/ui/src/components/ui/motion/slide-transition-stage.tsx` (+ `.stories.tsx`), `apps/ui/src/index.css`, `apps/ui/src/main.tsx`, `apps/ui/src/vite-env.d.ts`, `apps/ui/src/core/platform/reload-guard.ts`, `apps/ui/src/core/tour/tour-steps.ts`, `apps/ui/src/operator/OperatorView.tsx`, `apps/ui/src/operator/components/OperatorUtilityModals.tsx`, `apps/ui/src/operator/components/OperatorModalsStack.tsx`, `apps/ui/src/operator/hooks/useOperatorModalsAndLiturgy.ts`, `apps/ui/src/operator/spotlight/*`, `slices/navigation/ui/**`, `slices/keymap/ui/**`.
- **Contracts & Daemon**: `slices/navigation/contracts/settings-contracts.ts`, `slices/navigation/contracts/projector-contracts.ts`, `slices/navigation/daemon/routes/settings-router.ts`, `slices/keymap/daemon/routes/keymap-router.ts`, `apps/daemon/settings.json`.
- **Docs & Tests**: `docs/ARCHITECTURE.md`, `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, `docs/DESIGN.md`, `scripts/capture-screenshots.ts`, `slices/navigation/ui/__tests__/use-slide-transition-meta.test.tsx`, `e2e/operator-console.e2e.ts`.
