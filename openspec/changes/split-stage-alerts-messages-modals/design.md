# Design

## Context

See `proposal.md` for motivation. Currently:
- `slices/stage/ui/components/StageControlModal.tsx` (96 lines) renders a shared `Modal` with `STAGE_TABS = ['stage', 'timer', 'alerts']` and a top `SegmentedControl` switcher (`Palco`, `Cronômetro`, `Alertas`).
- Inside it, the three panels are already cleanly decomposed: `StageTabPanel.tsx` (119 lines), `TimerTabPanel.tsx` (189 lines), and `AlertsTabPanel.tsx` (195 lines), plus helpers `StageTabLayout.tsx` (31), `TimerModeInput.tsx` (60), `TimerReadoutCard.tsx` (48), and `ActiveAlertQueueStack.tsx` (110).
- All entry points (`topbar-tools-entries.tsx`, `topbar-tool-catalog.ts`, `TopBarStageStatusButtons.tsx`, `operator-tool-actions.ts`, `spotlight-tool-actions.ts`) already treat `stage`, `timer`, and `alerts` as 3 separate actions, passing a `tab` argument to `modals.openStageControl(tab)` in `useOperatorModalsAndLiturgy.ts` (209 lines).

## Goals / Non-Goals

**Goals:**
- Split `StageControlModal` into 3 standalone modals (`StageMessageModal`, `TimerControlModal`, `AlertsControlModal`) reusing the existing tab panel components directly.
- Eliminate the shared top `SegmentedControl` tab switcher and `PresencePanel` tab wrapper.
- Replace `openStageControl(tab)` with three explicit signals/openers (`openStageModal`, `openTimerModal`, `openAlertsModal`) so no component pretends the 3 dialogs are tabs of one screen.
- Keep `useOperatorModalsAndLiturgy.ts` compliant with the 200-line UI cap (extract stage modal state if needed).

**Non-Goals:**
- Changing daemon stage engine routes, SQLite/state schemas, or countdown/alert queue business logic.
- Redesigning the internal form fields of `StageTabPanel`, `TimerTabPanel`, or `AlertsTabPanel`.

## Decisions

1. **Wrap existing panels rather than rewriting them**:
   - *Rationale*: `StageTabPanel`, `TimerTabPanel`, and `AlertsTabPanel` are already isolated under 200 lines each. Each new modal simply mounts `<Modal>`, `<ModalHeader>` (with title + matching icon, NO `actions` tab switcher), and its corresponding panel.
   - *Modal sizing*: Size each modal honestly to its content (e.g., `StageMessageModal` compact, `TimerControlModal` medium, `AlertsControlModal` fitting the composer + `ActiveAlertQueueStack` cleanly).

2. **Mutual exclusivity vs independent open state**:
   - *Rationale*: Keeping three explicit boolean signals (`isStageModalOpen`, `isTimerModalOpen`, `isAlertsModalOpen`) inside a small helper hook (e.g. `useStageModalStates`) ensures `OperatorModalsStack` mounts each dialog cleanly and `useOperatorModalsAndLiturgy.ts` shrinks below 200 lines. Calling any opener can close the other two if desired, or let `Modal` focus trap handle one active dialog at a time.

3. **Remove dead `StageModalTab` union if unused**:
   - *Rationale*: Check repo-wide references after refactor; delete `StageModalTab` from `slices/stage/contracts/stage-contracts.ts` if no callers remain (full-ownership rule, no legacy shims).

## Risks / Trade-offs

- **[Risk]** Keyboard shortcuts or tour steps reference `stage-control-modal` test IDs or text → **Mitigation**: Grep for `StageControlModal`, `openStageControl`, and `StageModalTab` repo-wide and update every caller and E2E test in the same diff.
- **[Risk]** `useOperatorModalsAndLiturgy.ts` is already 209 lines → **Mitigation**: Extract the 3 modal open/close signals into a focused helper or hook rather than adding lines to it.
