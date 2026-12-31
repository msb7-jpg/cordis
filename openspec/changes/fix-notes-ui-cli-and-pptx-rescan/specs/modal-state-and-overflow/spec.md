# Spec Delta

## Purpose

Garante que modais compostos (como o de `Automações`) resetem estados de sub-modais e drawers ao fechar, fechem uma camada por vez com `Escape`, e mantenham menus/popovers internos totalmente roláveis até o último item dentro dos limites visuais do modal.

## ADDED Requirements

### Requirement: Modal content unmounts after close animation to reset all state
Every hosted modal MUST unmount its inner component state once its close transition completes, so reopening any modal always starts cleanly without stale sub-modals, drawers, tabs, or filters.

#### Scenario: User closes automation modal after opening OBS modal
- **WHEN** the user opens the `Automações` modal, opens the nested OBS or Lumikit connection modal, closes the modal flow via `Escape` or close button, and later reopens `Automações`
- **THEN** the nested OBS or Lumikit connection modal and drawer states are reset and closed on reopen

#### Scenario: Any other hosted modal reopens with clean ephemeral state
- **WHEN** a user opens any modal hosted in the operator modal stack, changes ephemeral UI state (such as filters, tabs, or nested dialogs), closes it, and reopens it after the exit transition finishes
- **THEN** the modal mounts fresh with default ephemeral state

### Requirement: Escape closes only the topmost active modal layer
Pressing `Escape` while multiple modals are open MUST close only the topmost modal in the global modal stack and leave underlying modals open, unless an inner popup or menu handles `Escape` first.

#### Scenario: User presses Escape on nested OBS modal
- **WHEN** `ObsConnectionModal` is open inside `AutomationModal` and the user presses `Escape`
- **THEN** `ObsConnectionModal` closes and `AutomationModal` remains open

### Requirement: Dropdown menus inside modals scroll cleanly to the last item
Scrollable menus or popovers rendered inside fixed-height modals MUST constrain their height to the available space so the user can scroll to and click the final item without clipping behind the modal edge.

#### Scenario: User scrolls add-node menu in automation modal
- **WHEN** the user opens the `+ Adicionar Nó` menu inside `AutomationModal` and scrolls to the bottom
- **THEN** the last menu item is fully visible and clickable inside the modal bounds
