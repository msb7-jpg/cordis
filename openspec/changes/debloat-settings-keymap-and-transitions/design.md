# Design

## Context

See `proposal.md` for motivation and scope. Current state from codebase survey:
- `monaco-editor` (`^0.58.0`) lives in `apps/ui/package.json` and is wrapped by `apps/ui/src/components/ui/json-editor.tsx` (442 lines), consumed solely by `slices/navigation/ui/components/SettingsModal.tsx` (135 lines) and `useSettingsModalController.ts` (194 lines).
- `jsonc-parser` (`^3.3.1`) lives in root `package.json` and is used by `SettingsRepository` (`slices/navigation/daemon/settings-repository.ts`), `settings-contracts.ts`, and `keymap-contracts.ts`. Internal persistence keeps working without Monaco.
- `useSettingsSelect` is actively used at runtime by `main.tsx`, `useOperatorController.ts`, `useLiveSlideStrip.ts`, and `TopBarToolSlots.tsx` (and `settings.media.previewStartMuted` is read in `MediaPreviewModal.tsx`). Raw/schema/save-raw queries are used **only** by `useSettingsModalController.ts`.
- Once `editor`, `disableProjectorTransitions`, and `textTransition*`/`mediaTransition*` are removed, every major settings section already has its own modal/UI (`theme` -> `Tema da Projeção`, `projector` -> `MonitorConfigModal`, `broadcast` -> `BroadcastStyleModal` inside `RemotePairingModal`, `cli` -> `CliAccessModal`, `topbar.slots` -> `+` button in `OperatorTopBar`). Only ~6 tiny headless preferences plus daemon startup `stage` defaults lack dedicated UI.
- `KeymapModal.tsx` (106 lines) is already read-only except for the footer `Editar atalhos (JSON)` button jumping into `SettingsModal` on the `keymap` tab.
- `ProjectionThemeModal.tsx` already dropped the `Transições` tab (under `standardize-projection-themes` 1.2) and now renders only `Fundos` and `Tipografia`. Dead visual slide transition code still lives in `ThemeTransitionsSection.tsx`, `ThemeTransitionPreviewStage.tsx`, `slide-transition-stage.tsx`, `slide-transition-stage.stories.tsx`, `useSlideTransitionMeta.ts`, `ProjectorStageLayers.tsx`, `projector-contracts.ts`, `main.tsx`, and `apps/daemon/settings.json`. `packages/core/src/fsm/fsm-reducer.ts`'s `applySlideTransition` is unrelated pure FSM index clamping. `apps/broadcast/src/BroadcastView.tsx` does not use `SlideTransitionStage`.

## Goals / Non-Goals

**Goals:**
- Drop `monaco-editor` completely from UI bundle, Vite config, CSS, and reload/keymap guards.
- Remove `SettingsModal`, `useSettingsModalController`, raw/schema/reset UI hooks, and the `Configurações (JSON)` entry from `Ferramentas`, `TopBarToolSlots`, and `SpotlightDialog`.
- Keep `Ferramentas` as the single, simple entry point for operational and system tools until the app grows enough preferences to warrant a unified Settings hub.
- Keep `KeymapModal` as a clean read-only VS Code–style shortcuts reference.
- Remove all remaining visual slide transition code cleanly end-to-end (UI, stories, contracts, projector stage, daemon default JSON).

**Non-Goals:**
- Building a VS Code–style `SettingsModal` now (explicitly deferred until Cordis accumulates more user-facing preferences).
- Removing internal `settings.json` / `keybindings.json` persistence or `jsonc-parser` from daemon/CLI.
- Changing pure FSM `applySlideTransition` index clamping or `BackgroundVideoLoop`'s `videoCrossfadeDurationMs`.
- Re-introducing custom keybinding editing (explicitly deferred).
- Reorganizing `Traduções Bíblicas Offline` out of `Operação & Apoio` (left unchanged for this change).

## Decisions

1. **Keep `SettingsRepository` / `KeymapRepository` and `jsonc-parser`, remove only UI raw/schema/save-raw plumbing**:
   - *Rationale*: Daemon, CLI (`cordis settings`, `cordis keymap`), and disk files still benefit from Zod v4 + `jsonc-parser`. Only `useSettingsRawQuery`, `useSettingsSchemaQuery`, `useSaveRawSettingsMutation`, `useKeymapRawQuery`, `useKeymapSchemaQuery`, `useSaveRawKeymapMutation`, and `useResetKeymapMutation` are editor-only and get removed.
   - *Alternative considered*: Removing `/raw` and `/schema` daemon routes immediately. Decided to evaluate CLI usage (`apps/daemon/src/cli/settings-commands.ts` uses `raw|schema`); keep routes needed by CLI or remove unused UI services only.

2. **Keep `Ferramentas` only; defer `SettingsModal` until Cordis grows**:
   - *Rationale*: With only ~6 small headless fields left (`performance.reduceMotionUi`, `bible.defaultVersion`, `bible.defaultDualVersion`, `liveStrip.defaultMinimized`/`defaultZoomIndex` — already persisted via `localStorage`, and `media.previewStartMuted`, plus startup `stage` defaults), a multi-category searchable modal adds bloat without reducing `Ferramentas` item count. Keeping those fields daemon/CLI-backed in `settings.json` and removing `SettingsModal` + `Configurações (JSON)` keeps the UI simpler and shrinks `Ferramentas` from 16 to 15 items.
   - *Alternative considered*: Consolidating `CLI`, `Atalhos de Teclado`, `Diagnóstico`, and `Projetor` into a tabbed `Configurações` hub. Deferred until more settings justify a central hub.

3. **Keep `performance.reduceMotionUi`, remove `performance.disableProjectorTransitions`**:
   - *Rationale*: `reduceMotionUi` controls UI motion (`MotionProvider`), which remains valid (configurable via `settings.json` / CLI). Once slide transitions are removed, `disableProjectorTransitions` and `data-disable-projector-transitions` become dead configuration and should be deleted.

4. **Remove all remaining dead transition files and schema keys**:
   - *Rationale*: `ProjectionThemeModal.tsx` already dropped the `Transições` tab, and `e2e/operator-console.e2e.ts` already asserts zero `Transições` buttons. Removing `ThemeTransitionsSection.tsx`, `ThemeTransitionPreviewStage.tsx`, `slide-transition-stage.tsx`, `slide-transition-stage.stories.tsx`, `useSlideTransitionMeta.ts` (+ test), and `textTransition*`/`mediaTransition*` clears out the remaining dead code cleanly.

5. **Clean separation of App vs System inside `Ferramentas` & `Spotlight`**:
   - *Rationale*: Removing `Configurações (JSON)` leaves `Operação & Apoio` (8 items) and `Configurações & Sistema` (7 items: `Atalhos de Teclado`, `Automações & OBS Studio`, `Linha de Comando (CLI)`, `Importar do Holyrics`, `Lixeira`, `Diagnóstico / Sobre`, `Guia da Interface`). Update `tour-steps.ts` (`tools-system` copy) so it no longer mentions `Configurações (JSON)` or customizable shortcuts.

## Risks / Trade-offs

- **[Risk]** Existing `settings.json` files on user machines contain `editor`, `disableProjectorTransitions`, `textTransition*`/`mediaTransition*`, or `"settings"` in `topbar.slots` → **Mitigation**: Ensure Zod parsing strips unknown legacy keys and filters out legacy `"settings"` from `topbar.slots` before `TopBarToolIdSchema` validation so existing user `settings.json` files never crash on load after upgrading.
- **[Risk]** `scripts/capture-screenshots.ts`, tour text, or E2E tests reference old modal titles/entries (`Configurações (JSON)`, `Transições`) → **Mitigation**: Update selectors, tour copy, and screenshot scripts in the same task group.
- **[Risk]** Removing `monaco-editor` leaves stale CSS/type declarations → **Mitigation**: Remove `vite-env.d.ts` declaration, `index.css` `.monaco-editor` rules, `reload-guard.ts` and `useKeybindings.ts` checks, and run `bun run check` (`fallow` + `tsc`).
- **[Trade-off]** Power users wanting to change `reduceMotionUi`, `bible.defaultVersion`, `bible.defaultDualVersion`, `media.previewStartMuted`, or `stage` startup defaults must use `cordis settings set` or edit `settings.json` directly until a unified Settings UI is added later.

## Migration Plan

1. Update `settings-contracts.ts` and `projector-contracts.ts` + `apps/daemon/settings.json` to drop editor, transition, and `'settings'` topbar slot fields safely (stripping legacy keys and filtering `"settings"` from `topbar.slots` on read).
2. Delete `SettingsModal.tsx`, `useSettingsModalController.ts`, `json-editor.tsx`, raw/schema/save-raw/reset UI hooks, and `isSettingsOpen`/`onOpenSettings` wiring; uninstall `monaco-editor`.
3. Remove `Editar atalhos (JSON)` from `KeymapModal.tsx` and keep it pure read-only.
4. Verify `ProjectionThemeModal` has no `Transições` tab and delete remaining transition files, wrapper, and `data-disable-projector-transitions`.
5. Remove `Configurações (JSON)` from `Ferramentas` / `TOPBAR_TOOL_CATALOG` / `Spotlight`, update `tour-steps.ts`, docs, and tests, then run `make check` and `make test-e2e`.
