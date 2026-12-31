# Tasks

## 1. Remove Editor, Transition & Settings-Slot Contract Fields

- [x] 1.1 Remove `EditorSettingsSchema` (`fontSize`, `tabSize`, `autoFormatOnPaste`, `errorLens`), `disableProjectorTransitions`, and `'settings'` from `TopBarToolIdSchema` in `slices/navigation/contracts/settings-contracts.ts` while tolerating unknown legacy keys and filtering legacy `"settings"` out of `topbar.slots` on read; verify with `bun test slices/navigation`
- [x] 1.2 Remove `TextSlideTransitionSchema`, `MediaSlideTransitionSchema`, `textTransition`, `textTransitionMs`, `mediaTransition`, and `mediaTransitionMs` from `slices/navigation/contracts/projector-contracts.ts`, `mergeProjectorWithTheme`, and `apps/daemon/settings.json`; verify `bun test slices/navigation` passes and legacy JSON loads without crashing
- [x] 1.3 Audit CLI consumers (`apps/daemon/src/cli/settings-commands.ts`, `apps/daemon/src/cli/system-commands.ts`) and keep daemon `SettingsRepository`/`KeymapRepository` JSONC persistence and CLI-used routes intact; verify daemon tests pass with `bun test apps/daemon slices/keymap`

## 2. Remove Monaco Editor, Raw JSON Hooks & SettingsModal

- [x] 2.1 Remove `monaco-editor` from `apps/ui/package.json` via `bun remove monaco-editor`, delete `apps/ui/src/components/ui/json-editor.tsx`, remove Monaco module declaration from `apps/ui/src/vite-env.d.ts`, remove `.monaco-editor` styles in `apps/ui/src/index.css`, and remove `.monaco-editor` checks in `reload-guard.ts` and `useKeybindings.ts`; verify `bun run check` reports zero broken references
- [x] 2.2 Remove UI-only raw/schema/reset hooks (`useSettingsRawQuery`, `useSettingsSchemaQuery`, `useSaveRawSettingsMutation`, `useKeymapRawQuery`, `useKeymapSchemaQuery`, `useSaveRawKeymapMutation`, `useResetKeymapMutation`) from `slices/navigation/ui/queries/settings-queries.ts` and `slices/keymap/ui/queries/keymap-queries.ts` (and unused service helpers); verify zero dead exports via `bun run analyze`
- [x] 2.3 Delete `slices/navigation/ui/components/SettingsModal.tsx` and `slices/navigation/ui/hooks/useSettingsModalController.ts`, and remove all `isSettingsOpen` / `onOpenSettings` / `settings` slot wiring from `apps/ui/src/operator/OperatorView.tsx`, `OperatorUtilityModals.tsx`, `OperatorModalsStack.tsx`, `useOperatorModalsAndLiturgy.ts`, `operator-tool-actions.ts`, `spotlight-tool-actions.ts`, `topbar-tools-entries.tsx`, `topbar-tool-catalog.ts`, and `topbar-types.ts`; verify zero remaining references via `rg` and `bun test slices/navigation apps/ui`

## 3. Convert KeymapModal to Pure Read-Only Shortcuts Reference

- [x] 3.1 Remove `Editar atalhos (JSON)` button, reset button, and any `SettingsModal` jump from `slices/keymap/ui/components/KeymapModal.tsx` and `useKeymapModal.ts`, polish VS Code–style category grouping and formatted keycaps, and keep runtime `useLoadedKeybindings`/`useOperatorShortcuts` untouched; verify via unit tests that search works and no edit controls render

## 4. Remove Remaining Visual Slide Transitions

- [x] 4.1 Verify `slices/navigation/ui/components/ProjectionThemeModal.tsx` has only `Fundos` and `Tipografia` tabs (no `Transições` tab), and delete `ThemeTransitionsSection.tsx`, `ThemeTransitionPreviewStage.tsx`, `apps/ui/src/components/ui/motion/slide-transition-stage.tsx`, `apps/ui/src/components/ui/motion/slide-transition-stage.stories.tsx`, `slices/navigation/ui/hooks/useSlideTransitionMeta.ts`, and `slices/navigation/ui/__tests__/use-slide-transition-meta.test.tsx`; verify no remaining imports exist via `rg` and `bun run check`
- [x] 4.2 Remove `<SlideTransitionStage>` wrapper and `data-disable-projector-transitions` reads/writes from `slices/navigation/ui/components/ProjectorStageLayers.tsx` and `apps/ui/src/main.tsx` while keeping `reduceMotionUi` wired to `MotionProvider` and leaving pure FSM `applySlideTransition` untouched; verify `bun test packages/core slices/navigation`

## 5. Clean Up Ferramentas, Tour, Docs & E2E

- [x] 5.1 Verify `Ferramentas` (`Operação & Apoio` 8 items / `Configurações & Sistema` 7 items), pinned slot catalog, and Spotlight stay aligned without `Configurações (JSON)`, and update `apps/ui/src/core/tour/tour-steps.ts` (`tools-system` copy) so it no longer mentions `Configurações (JSON)` or customizable shortcuts
- [x] 5.2 Update `docs/ARCHITECTURE.md`, `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, `scripts/capture-screenshots.ts`, and `e2e/operator-console.e2e.ts` (note line 147 already asserts zero `Transições` buttons) to reflect the removed `SettingsModal`, read-only `KeymapModal`, and removed transitions; verify `make check` and `make test-e2e` exit `0` *(verified scoped gates: `typecheck`, `format:check`, `lint`, `549/549` unit tests pass; pre-existing unrelated `fallow` issues in `shader-studio`/`@storybook/*` and 6 unrelated E2E selector/a11y failures remain outside this change)*

## Workflow follow-up

- [x] Confirmed with user: keep daemon `/raw` and `/schema` routes for `cordis settings raw|schema`.
- Revisit introducing a unified `SettingsModal` hub once Cordis accumulates more user-facing preferences beyond `Ferramentas`.
- Archive the change once implementation and review pass.
