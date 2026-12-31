# Proposal

## Why

Palco & Recados, Cronômetro, and Alertas currently share a single `StageControlModal` with a top `SegmentedControl` switcher (`Palco | Cronômetro | Alertas`), even though operators trigger them as three distinct actions from `Ferramentas`, pinnable TopBar slots, `TopBarStageStatusButtons`, and Spotlight. Splitting them into three standalone modals removes unnecessary mode-switching chrome and matches the operator's mental model.

## What Changes

- **BREAKING** Replace the unified `StageControlModal` (`slices/stage/ui/components/StageControlModal.tsx`) with three independent modal components:
  - `StageMessageModal` (Palco & Recados — renders `StageTabPanel` directly)
  - `TimerControlModal` (Cronômetro — renders `TimerTabPanel` directly)
  - `AlertsControlModal` (Alertas — renders `AlertsTabPanel` directly)
- Remove the top `SegmentedControl` tab switcher (`STAGE_TABS`) and `StageModalTab` routing prop from the modal layer; keep `StageTabLayout` (renamed or retained as a clean layout helper) and existing panel subcomponents (`TimerModeInput`, `TimerReadoutCard`, `ActiveAlertQueueStack`).
- Replace the single `openStageControl(tab)` / `isStageControlOpen` state in `useOperatorModalsAndLiturgy.ts` and `OperatorModalsStack.tsx` with three explicit modal signals/openers (`openStageModal`, `openTimerModal`, `openAlertsModal`) so each entry point opens its dedicated dialog directly.
- Update all entry points (`topbar-tools-entries.tsx`, `topbar-tool-catalog.ts`, `TopBarStageStatusButtons.tsx`, `operator-tool-actions.ts`, `spotlight-tool-actions.ts`) and tests to target the three separate modals.

## Capabilities

### New Capabilities
- `stage-control-modals`: Separate standalone dialogs for Stage/Messages (`Palco & Recados`), Timer (`Cronômetro`), and Alerts (`Alertas`) without a shared top tab switcher.

### Modified Capabilities
<!-- None — no existing specs under openspec/specs/. -->

## Impact

- **UI**: `slices/stage/ui/components/StageControlModal.tsx` (replaced by 3 focused modals), `StageTabPanel.tsx`, `TimerTabPanel.tsx`, `AlertsTabPanel.tsx`, `apps/ui/src/operator/components/OperatorModalsStack.tsx`, `apps/ui/src/operator/hooks/useOperatorModalsAndLiturgy.ts`, `apps/ui/src/operator/spotlight/operator-tool-actions.ts`, `apps/ui/src/operator/spotlight/spotlight-tool-actions.ts`, `slices/navigation/ui/components/topbar-tools-entries.tsx`, `slices/navigation/ui/components/topbar-tool-catalog.ts`, `slices/navigation/ui/components/TopBarStageStatusButtons.tsx`.
- **Contracts**: Evaluate whether `StageModalTab` in `slices/stage/contracts/stage-contracts.ts` has any remaining callers; remove it if dead (per full-ownership rule).
- **Docs & Tests**: `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, `docs/ARCHITECTURE.md`, and stage/operator unit & E2E tests.
