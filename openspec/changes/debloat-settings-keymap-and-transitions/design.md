# Design

## Context

See `proposal.md` for motivation and scope. Current state from codebase survey:
- `monaco-editor` (`^0.58.0`) lives in `apps/ui/package.json` and is wrapped by `apps/ui/src/components/ui/json-editor.tsx` (442 lines), consumed solely by `slices/navigation/ui/components/SettingsModal.tsx` (135 lines) and `useSettingsModalController.ts` (194 lines).
- `jsonc-parser` (`^3.3.1`) lives in root `package.json` and is used by `SettingsRepository` (`slices/navigation/daemon/settings-repository.ts`), `settings-contracts.ts`, and `keymap-contracts.ts`. Internal persistence keeps working without Monaco.
- `useSettingsSelect` is actively used at runtime by `main.tsx`, `useOperatorController.ts`, `useLiveSlideStrip.ts`, and `TopBarToolSlots.tsx`. Raw/schema queries are used **only** by `useSettingsModalController.ts`.
- `KeymapModal.tsx` (106 lines) is already read-only except for the footer `Editar atalhos (JSON)` button jumping into `SettingsModal` on the `keymap` tab.
- Visual slide transitions live in `ThemeTransitionsSection.tsx`, `slide-transition-stage.tsx`, `useSlideTransitionMeta.ts`, `ProjectorStageLayers.tsx`, `projector-contracts.ts`, `main.tsx`, and `apps/daemon/settings.json`. `packages/core/src/fsm/fsm-reducer.ts`'s `applySlideTransition` is unrelated pure FSM index clamping. `apps/broadcast/src/BroadcastView.tsx` does not use `SlideTransitionStage`.

## Goals / Non-Goals

**Goals:**
- Drop `monaco-editor` completely from UI bundle, Vite config, CSS, and reload/keymap guards.
- Deliver a fast, native Cordis VS Code–style Settings modal (left category sidebar + searchable right pane) writing through the existing structured `POST /api/settings` endpoint.
- Keep `KeymapModal` as a clean read-only VS Code–style shortcuts reference.
- Remove visual slide transitions cleanly end-to-end (UI, contracts, projector stage, daemon default JSON).
- Separate day-to-day operational tools from settings/system actions cleanly across `Ferramentas`, `TopBarToolSlots`, and `SpotlightDialog`.

**Non-Goals:**
- Removing internal `settings.json` / `keybindings.json` persistence or `jsonc-parser` from daemon/CLI.
- Changing pure FSM `applySlideTransition` index clamping or `BackgroundVideoLoop`'s `videoCrossfadeDurationMs`.
- Re-introducing custom keybinding editing (explicitly deferred).

## Decisions

1. **Keep `SettingsRepository` / `KeymapRepository` and `jsonc-parser`, remove only UI raw/schema plumbing**:
   - *Rationale*: Daemon, CLI (`cordis settings`, `cordis keymap`), and user-editable disk files still benefit from Zod v4 + `jsonc-parser`. Only `useSettingsRawQuery`, `useSettingsSchemaQuery`, `useKeymapRawQuery`, `useKeymapSchemaQuery`, `useSaveRawKeymapMutation`, `useResetKeymapMutation` are editor-only and get removed.
   - *Alternative considered*: Removing `/raw` and `/schema` daemon routes immediately. Decided to evaluate CLI usage (`apps/daemon/src/cli/settings-commands.ts` uses `raw|schema`); keep routes needed by CLI or remove unused UI services only.

2. **VS Code–style Settings modal built with Cordis primitives (`Modal`, `Input`, `Switch`, `SegmentedControl`, `ScrollArea`)**:
   - *Categories*: Only real active runtime preferences (`Geral & Interface`, `Desempenho`, `Bíblia`, `Faixa de Slides`, `Barra Superior`). Drop `EditorSettingsSchema` (`fontSize`, `tabSize`, `autoFormatOnPaste`, `errorLens`).
   - *State*: Use `@preact/signals-react` (`useSignal`, `useComputed`) for search query & active category; persist via `useUpdateSettingsMutation` with existing `settingsQueryKeys`.
   - *Height stability*: Fixed modal height (`fixed-lg`) so searching or switching categories never jumps.

3. **Keep `performance.reduceMotionUi`, remove `performance.disableProjectorTransitions`**:
   - *Rationale*: `reduceMotionUi` controls UI motion (`MotionProvider`), which remains valid. Once slide transitions are removed, `disableProjectorTransitions` and `data-disable-projector-transitions` become dead configuration and should be deleted.

4. **Supersede the `Transições` tab redesign note cleanly**:
   - *Rationale*: `docs/notes/notes.md` explicitly states transitions are bloat and must go. Removing `textTransition*`/`mediaTransition*` with Zod schema tolerance or clean stripping avoids lingering dead fields.

5. **Clean separation of App vs Settings in `Ferramentas` & `Spotlight`**:
   - *Rationale*: `topbar-tools-entries.tsx` already starts separating `Operação & Apoio` from `Configurações & Sistema`, but mixes `Automações & OBS Studio`, `Importar do Holyrics`, `Linha de Comando (CLI)`, and `Configurações (JSON)`. Rename `Configurações (JSON)` → `Configurações` and align `topbar-tool-catalog.ts` / `spotlight-tool-actions.ts` labels and grouping so worship operations (`Bíblia`, `Tema da Projeção`, `Palco & Recados`, `Cronômetro`, `Alertas`, `Apresentações`, `Controle Remoto`) stay cleanly separated from configuration/system (`Configurações`, `Atalhos de Teclado`, `Automações`, `Importar`, `Lixeira`, `Diagnóstico / Sobre`).

## Risks / Trade-offs

- **[Risk]** Existing `settings.json` files on user machines contain `editor`, `disableProjectorTransitions`, or `textTransition*`/`mediaTransition*` keys → **Mitigation**: Ensure Zod parsing uses explicit strip/tolerant migration so existing user `settings.json` files never crash on load after upgrading.
- **[Risk]** `scripts/capture-screenshots.ts` or E2E tests reference old modal titles/tabs (`Configurações (JSON)`, `Transições`) → **Mitigation**: Update selectors and screenshot scripts in the same task group.
- **[Risk]** Removing `monaco-editor` leaves stale CSS/type declarations → **Mitigation**: Remove `vite-env.d.ts` declaration, `index.css` `.monaco-editor` rules, `reload-guard.ts` and `useKeybindings.ts` checks, and run `bun run check` (`fallow` + `tsc`).

## Migration Plan

1. Update `settings-contracts.ts` and `projector-contracts.ts` + `apps/daemon/settings.json` to drop editor/transition fields safely (ignoring unknown legacy keys on read).
2. Replace `SettingsModal` and strip `KeymapModal` edit button; delete `json-editor.tsx` and uninstall `monaco-editor`.
3. Remove `ThemeTransitionsSection`, `slide-transition-stage.tsx`, `useSlideTransitionMeta.ts`, and `ProjectorStageLayers` transition wrapper.
4. Reorganize `Ferramentas` / `Spotlight` labels & grouping, update docs and tests, run `make check` and `make test-e2e`.
