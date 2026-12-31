# Spec Delta

## Purpose

Guarantees that operators can drag a song from the `Letras` tab and drop it into the `Roteiro` reliably without browser drag cancellation or conflicts with reorder pointer-event dragging.

## ADDED Requirements

### Requirement: Dragging a song to Roteiro preserves the active drag source until drop
When an operator starts dragging a song card from the `Letras` tab and drags over the `Roteiro` tab button or list, the drag operation SHALL NOT cancel by unmounting the HTML5 drag source node before the drop completes.

#### Scenario: Dragging a song across the Roteiro tab and dropping adds it
- **WHEN** the operator drags a song from `Letras`, hovers over `Roteiro` for more than 350ms, and drops it onto the roteiro list
- **THEN** the song is added to the roteiro at the expected position (or triggers the duplicate confirmation dialog if already present)

#### Scenario: Reordering existing roteiro items still works alongside external song drops
- **WHEN** the operator drags an existing roteiro item via its reorder handle
- **THEN** pointer-event reordering repositions the item without triggering OS upload handlers or breaking subsequent external song drops
