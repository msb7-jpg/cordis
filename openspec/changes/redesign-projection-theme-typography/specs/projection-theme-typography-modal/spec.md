# Spec Delta

## Purpose

Define o novo layout em 2 colunas da aba **Tipografia** em `ProjectionThemeModal`, incluindo prévia 16:9 ao vivo em largura total da coluna, guias de margem segura pixel-exact, presets de densidade de amostra, controles empilhados com entrada HEX validada e refit automático ao alterar a fonte.

## ADDED Requirements

### Requirement: Two-column typography layout preserves modal chrome and E2E hooks
The Typography tab of `ProjectionThemeModal` MUST render a two-column desktop layout with the live 16:9 preview column on the left and the vertically stacked typography controls column on the right, preserving the modal header (`Tema da Projeção`, `[Fundos] [Tipografia]`, close button), footer (`Restaurar Padrões`, `Fechar`, `Salvar Tema Global`), and the `[data-testid="theme-typography-preview"] [data-slot="aspect-fit-frame"]` DOM contract.

#### Scenario: Operator opens the Typography tab on desktop
- **WHEN** the operator opens `Tema da Projeção` and selects the `Tipografia` tab
- **THEN** the modal displays the live 16:9 preview filling the left column alongside the stacked typography controls on the right, separated by a vertical hairline divider, with no `Transições`, `Criar Fundo`, or `Presets:` elements present

### Requirement: Preview displays sample density presets and pixel-exact safe-area guides
The Typography preview MUST render via `<ProjectorScreen isPreview />` and provide a segmented preset selector with `2 linhas`, `4 linhas`, and `Versículo`, plus a toggle button (`Guias de margem`, active by default with `aria-pressed`) showing a dashed safe-area frame whose geometry matches `ForegroundTextDisplay`'s width-relative percentage `padding` on all four sides.

#### Scenario: Operator switches between sample density presets
- **WHEN** the operator selects `2 linhas`, `4 linhas`, or `Versículo`
- **THEN** the live `<ProjectorScreen isPreview />` updates immediately to render the corresponding `SONG` lines or `BIBLE` verse with `reference` (`Salmos 23:1 · ACF`) and effective background resolution (`defaultBackground` vs `bibleBackground`)

#### Scenario: Operator toggles safe-area margin guides and adjusts margin slider
- **WHEN** `Guias de margem` is active and the operator changes `Margem Segura Padrão`
- **THEN** the unscaled dashed safe-area border inside `ProjectorScreen` resizes using `padding: ${safeAreaMarginPercent}%` matching the live text inset 1:1 while keeping a crisp dashed stroke

#### Scenario: Operator hides safe-area margin guides
- **WHEN** the operator toggles `Guias de margem` off
- **THEN** the button updates `aria-pressed="false"` and the dashed guide overlay is hidden without altering the preview text layout

### Requirement: Stacked typography controls include framed hex color input and auto-fit reactivity
The right controls column MUST present, in order: `Fonte Padrão` full-width `Select`, a 2-column row containing `Alinhamento Vertical` `Select` and a framed `Cor do Texto` control (`ColorInput` swatch + editable uppercase `#RRGGBB` hex input), `Tamanho do Texto` slider with percentage readout, `Margem Segura Padrão` slider with percentage readout, and a 3-option `Peso (Negrito)` `SegmentedControl` (`Normal`, `Semi`, `Bold`). Changing `Fonte Padrão` MUST trigger auto-fit text measurement recalculation in the preview.

#### Scenario: Operator edits text color via hex code or swatch
- **WHEN** the operator enters a valid `#RRGGBB` hex code or selects a color using the `ColorInput` swatch
- **THEN** the draft `textColor` updates immediately and the 16:9 preview reflects the new color

#### Scenario: Operator enters an incomplete or invalid hex string
- **WHEN** the operator types an invalid hex value into the `Cor do Texto` input
- **THEN** the draft `textColor` is not corrupted with an invalid color value

#### Scenario: Operator changes the default font family
- **WHEN** the operator picks a different font from `Fonte Padrão`
- **THEN** the preview updates its font family and `useAutoFitContainer` re-runs font size measurement for the new font metrics
