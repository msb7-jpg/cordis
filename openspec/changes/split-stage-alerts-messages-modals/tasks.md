# Tasks

## 1. Create Three Standalone Stage Modals

- [ ] 1.1 Create `StageMessageModal.tsx`, `TimerControlModal.tsx`, and `AlertsControlModal.tsx` in `slices/stage/ui/components/` wrapping `StageTabPanel`, `TimerTabPanel`, and `AlertsTabPanel` directly without any shared `SegmentedControl` tab switcher; delete `StageControlModal.tsx` and verify each file is well under 200 lines
- [ ] 1.2 Add unit tests in `slices/stage/ui/__tests__/` confirming each standalone modal renders only its own controls and no cross-modal tab switcher; verify with `bun test slices/stage`

## 2. Rewire Operator State & All Entry Points

- [ ] 2.1 Replace `isStageControlOpen` / `openStageControl(tab)` in `apps/ui/src/operator/hooks/useOperatorModalsAndLiturgy.ts` (extracting a small helper if needed to stay `<= 200` lines) and `OperatorModalsStack.tsx` with three explicit modal states/openers (`openStageModal`, `openTimerModal`, `openAlertsModal`); verify `OperatorModalsStack` mounts all three dialogs cleanly
- [ ] 2.2 Update `apps/ui/src/operator/spotlight/operator-tool-actions.ts`, `spotlight-tool-actions.ts`, `slices/navigation/ui/components/topbar-tools-entries.tsx`, `topbar-tool-catalog.ts`, and `TopBarStageStatusButtons.tsx` to invoke the three distinct openers directly; verify no callers remain for `openStageControl` or `StageControlModal` via `rg`
- [ ] 2.3 Remove dead `StageModalTab` from `slices/stage/contracts/stage-contracts.ts` if zero references remain; verify with `bun run analyze`

## 3. Documentation & Full Verification

- [ ] 3.1 Update `docs/ARCHITECTURE.md`, `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, and stage/operator E2E assertions in `e2e/operator-console.e2e.ts` to verify clicking each menu entry and status pill opens its dedicated modal without top tabs; verify `make check` and `make test-e2e` exit `0`

## Workflow follow-up

- Archive the change after implementation and review pass.
