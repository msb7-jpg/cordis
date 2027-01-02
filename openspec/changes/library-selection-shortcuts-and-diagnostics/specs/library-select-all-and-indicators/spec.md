# Spec Delta

## Purpose

Adiciona seleção total via `Ctrl/Cmd + A` em Mídias e Arquivos (compatível com virtualização e guardas de foco/overlay), melhora o contraste visual de cards selecionados com checkmark explícito e exibe um contador compacto com ação `"Limpar"` abaixo da toolbar.

## ADDED Requirements

### Requirement: Scoped Ctrl/Cmd+A select-all in Media and PPTX libraries
`useMarqueeSelection` MUST support `enableSelectAll` (enabled for `MediaGridPanel` and `PptxFilesPanel`, disabled for `LiturgyRoteiroTab`). When enabled, pressing `(Ctrl || Cmd) + A` without `Shift` or `Alt` MUST select every ID in `orderedIds` (including off-screen virtualized items) even when nothing is currently selected, while calling `event.preventDefault()`.

#### Scenario: Operator presses Ctrl+A in Media or Files grid with nothing selected
- **WHEN** focus is outside editable inputs and no modal/menu/popover overlay is open, and the operator presses `Ctrl+A` (or `Cmd+A`)
- **THEN** all filtered items in the current folder (`orderedIds`) are added to `selectedIds` without selecting browser text

#### Scenario: Focus is inside SearchInput or an overlay is open or Shift is held
- **WHEN** the operator presses `Ctrl+A` inside an `INPUT`/`TEXTAREA`/`SELECT`/`contentEditable`, while a dialog/menu/popover is open, or presses `Ctrl+Shift+A` (`OPEN_AUTOMATION`)
- **THEN** library `selectAll` does NOT fire and native text selection or the automation shortcut works normally

### Requirement: High-contrast selection ring and checkmark badge on library cards
Selected cards in `MediaGridCard` (via `MediaThumbCard`) and `PptxDeckRow` MUST display both a high-contrast border/ring (`ring-2 ring-accent border-accent-strong`) and a filled top-right checkmark badge (`accent-solid` + `Check`), coexisting with `FrozenIndicatorIcon` and remaining visible even when the card is simultaneously live (`variant="positive"`), without altering unrelated `Card variant="selected"` consumers.

#### Scenario: Operator selects multiple cards including one currently live and frozen
- **WHEN** cards in `MediaGridPanel` or `PptxFilesPanel` are selected (including a card that is live and frozen)
- **THEN** every selected card shows a crisp high-contrast selection ring and top-right checkmark pill alongside the frozen indicator and without hiding the live emerald state

### Requirement: Compact collapsible selection counter bar below library toolbars
`MediaGridPanel` and `PptxFilesPanel` MUST render a shared `LibrarySelectionBar` inside a `CollapsibleRegion` directly below the toolbar whenever `selectedCount > 0`, displaying singular/plural Portuguese count (`"1 item selecionado"` / `"X itens selecionados"`) and a `"Limpar"` action button without crowding `SearchInput` at `1024px` window widths.

#### Scenario: Items are selected and then cleared
- **WHEN** `selectedCount` becomes `3` and the operator clicks `"Limpar"`
- **THEN** the bar smoothly expands showing `"3 itens selecionados"`, and clicking `"Limpar"` clears selection and smoothly collapses the bar without gap snapping
